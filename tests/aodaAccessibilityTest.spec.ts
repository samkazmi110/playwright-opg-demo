import { test, expect, Page, TestInfo } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { AxeViolation } from '../enums/a11y/axeViolation.type';
import { ElementDebugDetails } from '../enums/a11y/elementDebugDetails.type';

async function getElementDebugDetails(page: Page, selector: string): Promise<ElementDebugDetails> {
  const locator = page.locator(selector);
  const count = await locator.count();
  const maxSamples = Math.min(count, 2);
  const sampleElements: ElementDebugDetails['sampleElements'] = [];

  for (let i = 0; i < maxSamples; i++) {
    const sample = await locator.nth(i).evaluate((element) => ({
      tag: element.tagName.toLowerCase(),
      id: element.id || null,
      className: element.className || null,
      role: element.getAttribute('role'),
      ariaLabel: element.getAttribute('aria-label'),
      text: (element.textContent ?? '').trim().replace(/\s+/g, ' ').slice(0, 160),
      html: element.outerHTML.replace(/\s+/g, ' ').slice(0, 320)
    }));

    sampleElements.push(sample);
  }

  return { selector, count, sampleElements };
}

async function buildDeveloperReadableReport(page: Page, violations: AxeViolation[]): Promise<string> {
  const sections: string[] = [];

  for (const violation of violations) {
    const nodeDetails = await Promise.all(
      violation.nodes.slice(0, 3).map(async (node) => {
        const selector = node.target.join(' ');

        try {
          const debug = await getElementDebugDetails(page, selector);
          return {
            selector,
            failureSummary: node.failureSummary ?? 'No node-level summary from axe.',
            htmlFromAxe: node.html ?? 'N/A',
            debug
          };
        } catch {
          return {
            selector,
            failureSummary: node.failureSummary ?? 'No node-level summary from axe.',
            htmlFromAxe: node.html ?? 'N/A',
            debug: { selector, count: 0, sampleElements: [] }
          };
        }
      })
    );

    const nodeSection = nodeDetails
      .map((detail, index) => {
        const sampleLines = detail.debug.sampleElements.length
          ? detail.debug.sampleElements
              .map(
                (sample, sampleIndex) =>
                  `      sample ${sampleIndex + 1}: tag=${sample.tag}, id=${sample.id ?? 'none'}, class=${sample.className ?? 'none'}, role=${sample.role ?? 'none'}, aria-label=${sample.ariaLabel ?? 'none'}, text="${sample.text}", html="${sample.html}"`
              )
              .join('\n')
          : '      no matching live DOM elements found';

        return [
          `  node ${index + 1}:`,
          `    selector: ${detail.selector}`,
          `    matches: ${detail.debug.count}`,
          `    failure: ${detail.failureSummary.replace(/\s+/g, ' ').trim()}`,
          `    axe-html: ${detail.htmlFromAxe.replace(/\s+/g, ' ').trim()}`,
          sampleLines
        ].join('\n');
      })
      .join('\n');

    sections.push(
      [
        `[${violation.impact ?? 'unknown'}] ${violation.id}`,
        `help: ${violation.help}`,
        `url: ${violation.helpUrl}`,
        `description: ${(violation.description ?? 'N/A').replace(/\s+/g, ' ').trim()}`,
        nodeSection
      ].join('\n')
    );
  }

  return sections.join('\n\n');
}

function sanitizeAttachmentSegment(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40);
}

async function attachViolationElementScreenshots(page: Page, testInfo: TestInfo, violations: AxeViolation[]): Promise<string> {
  const lines: string[] = ['Per-element violation screenshots:'];
  let attachedCount = 0;

  for (let violationIndex = 0; violationIndex < violations.length; violationIndex++) {
    const violation = violations[violationIndex];
    const violationKey = sanitizeAttachmentSegment(violation.id || `violation-${violationIndex + 1}`);

    for (let nodeIndex = 0; nodeIndex < violation.nodes.length; nodeIndex++) {
      const node = violation.nodes[nodeIndex];
      const selector = node.target.join(' ');
      const locator = page.locator(selector);
      const count = await locator.count();

      if (count === 0) {
        lines.push(`- ${violation.id} | node ${nodeIndex + 1} | selector: ${selector} | no elements found at capture time`);
        continue;
      }

      for (let elementIndex = 0; elementIndex < count; elementIndex++) {
        const elementLocator = locator.nth(elementIndex);
        const attachmentName = [
          'aoda',
          'violation',
          `${violationIndex + 1}`,
          violationKey,
          `node-${nodeIndex + 1}`,
          `element-${elementIndex + 1}`
        ].join('-');

        try {
          await elementLocator.scrollIntoViewIfNeeded();
          const screenshot = await elementLocator.screenshot({ timeout: 5000 });

          await testInfo.attach(`${attachmentName}.png`, {
            body: screenshot,
            contentType: 'image/png'
          });

          attachedCount++;
          lines.push(`- ${violation.id} | node ${nodeIndex + 1} | selector: ${selector} | element ${elementIndex + 1}/${count} | attachment: ${attachmentName}.png`);
        } catch (error) {
          const message = error instanceof Error ? error.message : 'Unknown screenshot error';
          lines.push(`- ${violation.id} | node ${nodeIndex + 1} | selector: ${selector} | element ${elementIndex + 1}/${count} | screenshot failed: ${message}`);
        }
      }
    }
  }

  lines.push(`Total element screenshots attached: ${attachedCount}`);
  return lines.join('\n');
}

function formatViolationHeadline(violations: AxeViolation[]): string {
  return violations
    .map((violation) => {
      const targets = violation.nodes
        .slice(0, 3)
        .map((node) => node.target.join(' '))
        .join(' | ');

      return `- [${violation.impact ?? 'unknown'}] ${violation.id}: ${violation.help}\n  ${violation.helpUrl}\n  targets: ${targets}`;
    })
    .join('\n\n');
}

test.describe('AODA Accessibility Checks', () => {
  test('homepage should have no serious or critical axe violations', async ({ page }, testInfo) => {
    await page.goto('/');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa'])
      .analyze();

    const seriousAndCriticalViolations = accessibilityScanResults.violations.filter(
      (violation) => violation.impact === 'serious' || violation.impact === 'critical'
    );

    const normalizedViolations = seriousAndCriticalViolations as AxeViolation[];

    if (normalizedViolations.length > 0) {
      const developerReadableReport = await buildDeveloperReadableReport(page, normalizedViolations);
      const screenshotIndex = await attachViolationElementScreenshots(page, testInfo, normalizedViolations);

      await testInfo.attach('aoda-violations-readable.txt', {
        body: Buffer.from(developerReadableReport, 'utf8'),
        contentType: 'text/plain'
      });

      await testInfo.attach('aoda-violation-screenshots-index.txt', {
        body: Buffer.from(screenshotIndex, 'utf8'),
        contentType: 'text/plain'
      });

      await testInfo.attach('aoda-violations-raw.json', {
        body: Buffer.from(JSON.stringify(normalizedViolations, null, 2), 'utf8'),
        contentType: 'application/json'
      });
    }

    expect(
      normalizedViolations,
      `Found serious/critical accessibility issues:\n${formatViolationHeadline(normalizedViolations)}\n\nOpen report attachments: aoda-violations-readable.txt and aoda-violation-screenshots-index.txt`
    ).toEqual([]);
  });
});
