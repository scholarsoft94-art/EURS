<?php
declare(strict_types=1);
require_once __DIR__ . '/config.php';

$pdo = db();
$totalOpenJobs = (int) $pdo->query("SELECT COUNT(*) FROM jobs WHERE status = 'open'")->fetchColumn();
$remoteCount = (int) $pdo->query("SELECT COUNT(*) FROM jobs WHERE status = 'open' AND work_mode = 'Remote'")->fetchColumn();
$companyCount = (int) $pdo->query("SELECT COUNT(DISTINCT company_slug) FROM jobs WHERE status = 'open'")->fetchColumn();

$featuredStmt = $pdo->query(
    "SELECT id, title, company, company_initials, company_color, work_mode, salary_min, salary_max, currency, summary
     FROM jobs WHERE status = 'open' ORDER BY salary_max DESC LIMIT 6"
);
$featuredJobs = $featuredStmt->fetchAll();

$activeNav = 'home';
$pageTitle = 'EURS — Search Verified Jobs';
require __DIR__ . '/partials/header.php';
?>

<main>
  <!-- Hero Section -->
  <section class="hero-section">
    <div class="container">
      <div class="hero-grid">
        <div style="display:flex; flex-direction:column; justify-content:center;">
          <p class="hero-kicker">Success-based placement platform</p>
          <h1 class="hero-title">Search verified jobs. Pay commission only when hired.</h1>
          <p class="hero-sub">
            Skip silent job boards and monthly paywalls. EURS connects candidates directly with
            transparently compensated teams—and only earns a simple success fee after a signed offer starts.
          </p>

          <form action="jobs.php" method="get" class="search-bar">
            <input
              type="text"
              name="q"
              class="search-input"
              placeholder="Job title, skill, or company"
              aria-label="Search jobs by keyword"
            />
            <span class="search-divider" aria-hidden="true"></span>
            <input
              type="text"
              name="loc"
              class="search-input search-loc"
              placeholder="City or remote"
              aria-label="Filter jobs by location"
            />
            <button type="submit" class="btn btn-primary">Search Open Jobs</button>
          </form>

          <div class="quick-links">
            <span>Popular:</span>
            <a href="jobs.php?mode=Remote">Remote jobs</a>
            <a href="jobs.php?dept=Engineering">Engineering</a>
            <a href="jobs.php?dept=Design">Design</a>
            <a href="jobs.php?dept=Product">Product</a>
            <a href="jobs.php?dept=Data">Data</a>
            <a href="jobs.php?dept=Finance">Finance</a>
          </div>
        </div>

        <div class="hero-media">
          <img
            src="assets/images/office_hero_workspace_1797681787724.jpg"
            alt="Modern architectural workspace at a hiring company on EURS"
          />
        </div>
      </div>

      <div class="proof-strip">
        <div>
          <div class="proof-num"><?= $totalOpenJobs ?></div>
          <div class="proof-label">Verified open jobs with salary bands</div>
        </div>
        <div>
          <div class="proof-num"><?= $remoteCount ?></div>
          <div class="proof-label">Remote-friendly opportunities live now</div>
        </div>
        <div>
          <div class="proof-num">$0</div>
          <div class="proof-label">Upfront cost to browse, save, or apply</div>
        </div>
        <div>
          <div class="proof-num">2% / 12%</div>
          <div class="proof-label">Success fee only after a signed start</div>
        </div>
      </div>
    </div>
  </section>

  <!-- Featured Jobs -->
  <section class="section">
    <div class="container">
      <div class="section-head">
        <div>
          <h2 class="section-title">Highest-value jobs open right now</h2>
          <p class="section-sub">
            Every job below carries a published base salary range across <?= $companyCount ?> active hiring teams.
          </p>
        </div>
        <a href="jobs.php" class="link-accent" style="font-size:14px;">Browse all <?= $totalOpenJobs ?> jobs →</a>
      </div>

      <div class="grid-3">
        <?php foreach ($featuredJobs as $job): ?>
          <a href="jobs.php?id=<?= (int) $job['id'] ?>" class="card card-hover job-card">
            <div class="job-card-head">
              <span class="monogram" style="background: <?= e($job['company_color']) ?>;">
                <?= e($job['company_initials']) ?>
              </span>
              <div style="min-width:0;">
                <div class="job-card-meta"><?= e($job['company']) ?> · <?= e($job['work_mode']) ?></div>
                <h3 class="job-card-title"><?= e($job['title']) ?></h3>
              </div>
            </div>
            <p class="job-card-summary"><?= e($job['summary']) ?></p>
            <div class="job-card-foot">
              <span class="font-mono" style="font-weight:500; color:#111827;">
                <?= e(format_salary((int) $job['salary_min'], (int) $job['salary_max'], (string) $job['currency'])) ?>
              </span>
              <span class="secondary">View job →</span>
            </div>
          </a>
        <?php endforeach; ?>
      </div>
    </div>
  </section>

  <!-- Commission Model & Interactive Calculator -->
  <section class="section section-white">
    <div class="container">
      <div class="grid-2" style="align-items:start;">
        <div>
          <h2 class="section-title">Why paying a success commission gets you hired faster</h2>
          <p class="section-sub">
            Most job boards profit from ads and volume—even when you never hear back. EURS only
            earns when an introduction turns into a verified, signed offer you want to accept.
          </p>

          <div class="step-list">
            <div class="step-row">
              <span class="step-num">01.</span>
              <div>
                <h3 style="font-size:16px; font-weight:600;">Search verified jobs</h3>
                <p class="secondary" style="font-size:14px; margin-top:4px;">Every opening displays its confirmed annual compensation band, work mode, and team scope upfront.</p>
              </div>
            </div>
            <div class="step-row">
              <span class="step-num">02.</span>
              <div>
                <h3 style="font-size:16px; font-weight:600;">Reach hiring managers directly</h3>
                <p class="secondary" style="font-size:14px; margin-top:4px;">Commission-backed applications bypass automated queues and land straight with the decision maker reviewing the job.</p>
              </div>
            </div>
            <div class="step-row">
              <span class="step-num">03.</span>
              <div>
                <h3 style="font-size:16px; font-weight:600;">Benchmark and negotiate your offer</h3>
                <p class="secondary" style="font-size:14px; margin-top:4px;">Compare base pay and equity against live job data on EURS so you sign at market value.</p>
              </div>
            </div>
            <div class="step-row">
              <span class="step-num">04.</span>
              <div>
                <h3 style="font-size:16px; font-weight:600;">Pay commission only on success</h3>
                <p class="secondary" style="font-size:14px; margin-top:4px;">Zero upfront cost, zero monthly subscription. Commissions settle strictly after a signed offer starts.</p>
              </div>
            </div>
          </div>
        </div>

        <div class="calc-box">
          <div class="calc-head">
            <div>
              <h3 style="font-size:18px; font-weight:600;">Commission calculator</h3>
              <p class="muted" style="font-size:12px; margin-top:2px;">See the exact fee before you opt into placement.</p>
            </div>
            <div class="seg seg-white" role="group" aria-label="Commission payer type">
              <button type="button" id="btn-candidate" class="active">Candidate (2%)</button>
              <button type="button" id="btn-employer">Employer (12%)</button>
            </div>
          </div>

          <div style="margin-top:24px;">
            <div style="display:flex; justify-content:space-between; align-items:baseline; margin-bottom:8px;">
              <label for="salary-slider" id="calc-label" style="font-size:14px; font-weight:500;">Target annual base salary</label>
              <span id="calc-salary" class="font-mono" style="font-size:24px; font-weight:500;">$160,000</span>
            </div>
            <input id="salary-slider" type="range" min="60000" max="320000" step="5000" value="160000" style="width:100%; accent-color:#1D4ED8; cursor:pointer;" />
            <div class="font-mono muted" style="display:flex; justify-content:space-between; font-size:11px; margin-top:4px;">
              <span>$60k</span><span>$190k</span><span>$320k</span>
            </div>
          </div>

          <div class="calc-rows">
            <div class="calc-row">
              <span class="secondary">Upfront fee to search &amp; apply</span>
              <span class="font-mono" style="color:#15803D; font-weight:500;">$0</span>
            </div>
            <div class="calc-row">
              <span id="calc-fee-label" class="secondary">Success commission (2% after signed offer)</span>
              <span id="calc-fee" class="font-mono" style="font-weight:500;">$3,200</span>
            </div>
            <div class="calc-row">
              <span id="calc-row3-label" class="secondary">3 interest-free monthly installments</span>
              <span id="calc-row3-val" class="font-mono">$1,067 / mo</span>
            </div>
            <div class="calc-row calc-row-accent">
              <span id="calc-total-label">First-year gross after commission</span>
              <span id="calc-total-val" class="font-mono" style="color:#1D4ED8;">$156,800</span>
            </div>
          </div>

          <div style="margin-top:20px; display:flex; justify-content:space-between; align-items:center; gap:12px; flex-wrap:wrap;">
            <span class="muted" style="font-size:12px;">Backed by a 90-day placement protection guarantee.</span>
            <a id="calc-cta" href="jobs.php" class="btn btn-primary btn-sm">Start Searching</a>
          </div>
        </div>
      </div>

      <!-- Comparison Table -->
      <div style="margin-top:56px; padding-top:40px; border-top:1px solid var(--border);">
        <h3 style="font-size:22px; font-weight:700; margin-bottom:20px;">How EURS compares</h3>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>What you get</th>
                <th style="color:#1D4ED8;">EURS</th>
                <th>Public job boards</th>
                <th>Paid subscriptions</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td style="font-weight:500;">Upfront cost to browse and save jobs</td>
                <td class="td-eurs font-mono">$0</td>
                <td class="muted font-mono">$0</td>
                <td class="muted font-mono">$39–$79 / mo</td>
              </tr>
              <tr>
                <td style="font-weight:500;">Published salary range on every job</td>
                <td class="td-eurs">Required</td>
                <td class="muted">Rarely listed</td>
                <td class="muted">Inconsistent</td>
              </tr>
              <tr>
                <td style="font-weight:500;">Direct hiring-team introduction</td>
                <td class="td-eurs">Included on commission</td>
                <td class="muted">No</td>
                <td class="muted">No</td>
              </tr>
              <tr>
                <td style="font-weight:500;">Offer benchmarking &amp; negotiation guidance</td>
                <td class="td-eurs">Included</td>
                <td class="muted">No</td>
                <td class="muted">Self-serve only</td>
              </tr>
              <tr>
                <td style="font-weight:500;">90-day placement protection guarantee</td>
                <td class="td-eurs">Full credit / refund</td>
                <td class="muted">None</td>
                <td class="muted">None</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  </section>

  <!-- Hiring Teams Split -->
  <section class="section">
    <div class="container">
      <div class="grid-2" style="align-items:stretch;">
        <div class="hero-media">
          <img
            src="assets/images/company_harbor_fintech_1797681788931.jpg"
            alt="Waterfront conference room used by teams hiring on EURS"
          />
        </div>
        <div style="display:flex; flex-direction:column; justify-content:center;">
          <h2 class="section-title">Built for teams hiring carefully, and candidates choosing thoughtfully</h2>
          <p class="section-sub">
            Every company on EURS shares clear working practices, team stage, and actual annual pay
            bands before an interview is ever scheduled. Explore hiring teams directly or publish
            an open job with zero listing fee.
          </p>
          <ul class="prose-list" style="margin-top:20px;">
            <li>Free to publish openings and receive qualified applications.</li>
            <li>Flat 12% employer commission payable only after a hire starts.</li>
            <li>90-day replacement credit or full fee refund included on every placement.</li>
          </ul>
          <div style="margin-top:28px; display:flex; gap:12px; flex-wrap:wrap;">
            <a href="post-job.php" class="btn btn-primary">Post a Job</a>
            <a href="companies.php" class="btn btn-secondary">Explore Companies</a>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- FAQ -->
  <section class="section section-white" style="border-bottom:0;">
    <div class="container">
      <div style="max-width:920px; margin:0 auto 28px;">
        <h2 class="section-title">Common questions about commissions</h2>
        <p class="section-sub">Plain answers on fees, timing, and placement protection.</p>
      </div>
      <div class="faq-list">
        <details class="faq-item" open>
          <summary>When do I actually pay a commission on EURS?</summary>
          <p>Never upfront. Searching, filtering, saving jobs, and tracking applications cost $0. A commission is due only after a candidate accepts a signed offer and begins the job.</p>
        </details>
        <details class="faq-item">
          <summary>How are candidate and employer commissions structured?</summary>
          <p>Candidates opting into direct representation pay a flat 2% success commission on first-year base salary, payable in three interest-free monthly installments after starting. Employers hiring through EURS pay a 12% placement fee only when a hire starts—well below traditional 20–25% agency retainers.</p>
        </details>
        <details class="faq-item">
          <summary>What happens if the job does not work out?</summary>
          <p>Every commission-backed placement includes a 90-day protection window. If an employment relationship ends within the first 90 days, EURS refunds or credits the placement commission in full.</p>
        </details>
        <details class="faq-item">
          <summary>Why does a commission model produce better matches?</summary>
          <p>Because EURS only earns when a hire succeeds and stays past 90 days, our incentives stay aligned with accurate salary transparency, responsive hiring teams, and durable long-term fits.</p>
        </details>
      </div>
    </div>
  </section>

  <!-- Final CTA -->
  <section class="cta-band">
    <div class="container cta-inner">
      <div style="max-width:600px;">
        <h2 style="font-size:28px; font-weight:700; letter-spacing:-0.02em;">
          Start searching at zero cost. Pay only when your next job begins.
        </h2>
        <p style="margin-top:8px; font-size:14px; color:#D1D5DB;">
          Browse <?= $totalOpenJobs ?> open jobs across engineering, design, product, data, and finance with published compensation bands.
        </p>
      </div>
      <div style="display:flex; gap:12px; flex-wrap:wrap;">
        <a href="jobs.php" class="btn btn-light">Browse Open Jobs</a>
        <a href="post-job.php" class="btn btn-outline-light">Post a Job</a>
      </div>
    </div>
  </section>
</main>

<script>
  (function () {
    let mode = 'candidate';
    const slider = document.getElementById('salary-slider');
    const btnCand = document.getElementById('btn-candidate');
    const btnEmp = document.getElementById('btn-employer');
    const fmt = (n) => '$' + Math.round(n).toLocaleString('en-US');

    function render() {
      const salary = Number(slider.value);
      const isCand = mode === 'candidate';
      const rate = isCand ? 0.02 : 0.12;
      const fee = Math.round(salary * rate);

      btnCand.classList.toggle('active', isCand);
      btnEmp.classList.toggle('active', !isCand);

      document.getElementById('calc-label').textContent = isCand
        ? 'Target annual base salary'
        : 'Job annual base salary';
      document.getElementById('calc-salary').textContent = fmt(salary);
      document.getElementById('calc-fee-label').textContent =
        'Success commission (' + Math.round(rate * 100) + '% after signed offer)';
      document.getElementById('calc-fee').textContent = fmt(fee);

      if (isCand) {
        document.getElementById('calc-row3-label').textContent = '3 interest-free monthly installments';
        document.getElementById('calc-row3-val').textContent = fmt(fee / 3) + ' / mo';
        document.getElementById('calc-total-label').textContent = 'First-year gross after commission';
        document.getElementById('calc-total-val').textContent = fmt(salary - fee);
        document.getElementById('calc-cta').textContent = 'Start Searching';
        document.getElementById('calc-cta').setAttribute('href', 'jobs.php');
      } else {
        const agency = Math.round(salary * 0.22);
        document.getElementById('calc-row3-label').textContent = 'Typical agency retainer (~22% fee)';
        document.getElementById('calc-row3-val').textContent = fmt(agency);
        document.getElementById('calc-total-label').textContent = 'Estimated savings per hire';
        document.getElementById('calc-total-val').textContent = fmt(Math.max(0, agency - fee));
        document.getElementById('calc-cta').textContent = 'Post a Job';
        document.getElementById('calc-cta').setAttribute('href', 'post-job.php');
      }
    }

    btnCand.addEventListener('click', () => { mode = 'candidate'; render(); });
    btnEmp.addEventListener('click', () => { mode = 'employer'; render(); });
    slider.addEventListener('input', render);
    render();
  })();
</script>

<?php require __DIR__ . '/partials/footer.php'; ?>
