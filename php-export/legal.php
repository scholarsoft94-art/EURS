<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$tab = (string) ($_GET['tab'] ?? 'privacy');
$validTabs = ['privacy', 'terms', 'refunds', 'eu-rules'];
if (!in_array($tab, $validTabs, true)) {
    $tab = 'privacy';
}

$activeNav = '';
$pageTitle = 'Legal & Trust — EURS';
require __DIR__ . '/partials/header.php';
?>

<main class="container section">
  <div style="max-width: 900px; margin: 0 auto;">
    <div style="padding-bottom: 24px; border-bottom: 1px solid var(--border);">
      <div style="font-size:12px; font-weight:500; color:var(--accent); margin-bottom:6px;">Trust &amp; compliance</div>
      <h1 style="font-size:32px; font-weight:700; letter-spacing:-0.02em;">Legal policies &amp; European hiring rules</h1>
      <p class="secondary" style="font-size:14px; margin-top:8px;">
        Clear terms governing data privacy, PayPal payments, refunds, and European candidate-protection rules. Last updated: December 2026.
      </p>
    </div>

    <div class="seg seg-subtle" style="margin-top: 24px; flex-wrap: wrap;">
      <a href="legal.php?tab=privacy" class="<?= $tab === 'privacy' ? 'active' : '' ?>">Privacy Policy</a>
      <a href="legal.php?tab=terms" class="<?= $tab === 'terms' ? 'active' : '' ?>">Terms of Service</a>
      <a href="legal.php?tab=refunds" class="<?= $tab === 'refunds' ? 'active' : '' ?>">Refund Policy</a>
      <a href="legal.php?tab=eu-rules" class="<?= $tab === 'eu-rules' ? 'active' : '' ?>">EU Hiring Rules</a>
    </div>

    <article class="card" style="margin-top: 20px; padding: 32px; display:flex; flex-direction:column; gap:24px;">
      <?php if ($tab === 'privacy'): ?>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">1. Data We Process (GDPR)</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            EURS processes only the information you submit to search jobs, manage applications, publish listings, or verify optional PayPal purchases: your account name, email address, optional portfolio/LinkedIn URLs, saved jobs, applications, alerts, and payment order references.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">2. Payment Processing &amp; Security</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Card and bank details are processed solely by PayPal. EURS never receives or stores full card numbers—only PayPal order IDs, capture IDs, SKU codes, and signed verification receipts.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">3. Your GDPR Rights</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Under EU GDPR you may access, correct, export, or delete your personal data at any time from your EURS profile, workspace, or by emailing <strong>privacy@eurs.app</strong>.
          </p>
        </section>
      <?php elseif ($tab === 'terms'): ?>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">1. Free Job Board &amp; Direct Applications</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Browsing open jobs, viewing company profiles, saving listings, and submitting direct job applications on EURS is free. EURS is a job discovery platform and does not guarantee interviews or employment offers.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">2. Employer Listings &amp; Boosts</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Employers must publish accurate jobs with transparent salary bands and lawful non-discriminatory requirements. Featured Job Boosts (€199 per 30 days) elevate visibility across EURS search results.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">3. Optional Smart Job Match Tools</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Optional candidate Smart Job Match passes unlock self-service digital screening reports and expanded match scores only—they are never required to view or apply to open jobs.
          </p>
        </section>
      <?php elseif ($tab === 'refunds'): ?>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">1. 14-Day EU Consumer Cooling-Off Notice</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Under EU Consumer Rights Directive 2011/83/EU, buyers normally have 14 days to withdraw from online purchases. For immediately delivered digital tools (Smart Job Match reports), requesting instant delivery begins service immediately; contact us if you experienced duplicate billing or technical errors.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">2. Employer Featured Boost Refunds</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Featured Job Boosts (€199) are refundable in full within 48 hours if a listing is unpublished due to an error, or pro-rata if EURS experiences a prolonged outage.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">3. Automatic PayPal Revocation Sync</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            When a PayPal refund, reversal, or chargeback webhook event is verified, EURS automatically marks the associated Match Pass as refunded and removes Featured promotion status.
          </p>
        </section>
      <?php else: ?>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">Charging Candidates vs. Employers in Europe</h2>
          <p class="secondary" style="font-size:14px; line-height:1.65;">
            Across many European countries (including Germany, France, Belgium, and Spain) and under <strong>ILO Convention No. 181</strong>, private employment agencies are prohibited or heavily restricted from charging job seekers fees to apply for jobs or taking placement commissions from candidate salaries.
          </p>
        </section>
        <section>
          <h2 style="font-size:20px; font-weight:600; margin-bottom:8px;">Why Employer-Funded Pricing Is the Default</h2>
          <ul class="prose-list" style="font-size:14px; line-height:1.65;">
            <li><strong>Featured Job Boosts (€199)</strong>, <strong>Hiring Suite (€149/mo)</strong>, and optional employer placement fees (12%) are charged solely to employers—compliant across EU member states.</li>
            <li>Job browsing, saving, and direct applications remain <strong>100% free for candidates</strong>.</li>
            <li>Optional candidate digital tools (Smart Job Match) must remain optional self-service analytics—not a gatekeeper fee to access jobs—and should be disabled or verified with local counsel before charging candidates in restricted EU jurisdictions.</li>
          </ul>
        </section>
      <?php endif; ?>
    </article>
  </div>
</main>

<?php require __DIR__ . '/partials/footer.php'; ?>
