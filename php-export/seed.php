<?php
declare(strict_types=1);

function ensure_schema_and_seed(PDO $pdo): void
{
    $pdo->exec("
        CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            email TEXT NOT NULL UNIQUE,
            password_hash TEXT NOT NULL,
            headline TEXT NOT NULL DEFAULT '',
            location TEXT NOT NULL DEFAULT '',
            portfolio_url TEXT NOT NULL DEFAULT '',
            linkedin_url TEXT NOT NULL DEFAULT '',
            resume_url TEXT NOT NULL DEFAULT '',
            bio TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL
        );

        CREATE TABLE IF NOT EXISTS companies (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            slug TEXT NOT NULL UNIQUE,
            name TEXT NOT NULL,
            initials TEXT NOT NULL,
            accent_bg TEXT NOT NULL,
            industry TEXT NOT NULL,
            headquarters TEXT NOT NULL,
            size_label TEXT NOT NULL,
            founded TEXT NOT NULL,
            stage TEXT NOT NULL,
            tagline TEXT NOT NULL,
            about TEXT NOT NULL,
            culture_highlights TEXT NOT NULL,
            image_url TEXT NOT NULL DEFAULT ''
        );

        CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            owner_id INTEGER NULL,
            title TEXT NOT NULL,
            company TEXT NOT NULL,
            company_slug TEXT NOT NULL,
            company_initials TEXT NOT NULL,
            company_color TEXT NOT NULL,
            department TEXT NOT NULL,
            location TEXT NOT NULL,
            work_mode TEXT NOT NULL,
            employment_type TEXT NOT NULL,
            experience_level TEXT NOT NULL,
            salary_min INTEGER NOT NULL,
            salary_max INTEGER NOT NULL,
            currency TEXT NOT NULL DEFAULT 'USD',
            summary TEXT NOT NULL,
            description TEXT NOT NULL,
            responsibilities TEXT NOT NULL DEFAULT '[]',
            qualifications TEXT NOT NULL DEFAULT '[]',
            benefits TEXT NOT NULL DEFAULT '[]',
            status TEXT NOT NULL DEFAULT 'open',
            apply_url TEXT NOT NULL DEFAULT '',
            listing_plan TEXT NOT NULL DEFAULT 'standard',
            featured INTEGER NOT NULL DEFAULT 0,
            featured_order_id TEXT NOT NULL DEFAULT '',
            featured_until TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS saved_jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            job_id INTEGER NOT NULL,
            created_at TEXT NOT NULL,
            UNIQUE(user_id, job_id),
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS applications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            job_id INTEGER NOT NULL,
            job_title TEXT NOT NULL,
            company TEXT NOT NULL,
            location TEXT NOT NULL,
            work_mode TEXT NOT NULL,
            salary_display TEXT NOT NULL,
            applicant_name TEXT NOT NULL,
            applicant_email TEXT NOT NULL,
            portfolio_url TEXT NOT NULL DEFAULT '',
            linkedin_url TEXT NOT NULL DEFAULT '',
            cover_note TEXT NOT NULL DEFAULT '',
            status TEXT NOT NULL DEFAULT 'Applied',
            notes TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            updated_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS match_passes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            tier TEXT NOT NULL,
            order_id TEXT NOT NULL,
            capture_id TEXT NOT NULL DEFAULT '',
            receipt_token TEXT NOT NULL DEFAULT '',
            price_usd REAL NOT NULL DEFAULT 0,
            expires_at_ms INTEGER NOT NULL,
            status TEXT NOT NULL DEFAULT 'active',
            unlocked_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS billing_statements (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            job_id INTEGER NULL,
            invoice_number TEXT NOT NULL,
            title TEXT NOT NULL,
            plan TEXT NOT NULL,
            amount_eur REAL NOT NULL,
            status TEXT NOT NULL DEFAULT 'pending',
            due_date TEXT NOT NULL,
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
            FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
        );

        CREATE TABLE IF NOT EXISTS job_alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            label TEXT NOT NULL,
            query_text TEXT NOT NULL DEFAULT '',
            location TEXT NOT NULL DEFAULT '',
            work_mode TEXT NOT NULL DEFAULT 'All',
            department TEXT NOT NULL DEFAULT 'All',
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS email_notifications (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER NOT NULL,
            type TEXT NOT NULL,
            to_email TEXT NOT NULL,
            subject TEXT NOT NULL,
            summary TEXT NOT NULL,
            delivery_status TEXT NOT NULL,
            provider TEXT NOT NULL DEFAULT 'none',
            provider_message_id TEXT NOT NULL DEFAULT '',
            created_at TEXT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS paypal_revocations (
            order_id TEXT PRIMARY KEY,
            reason TEXT NOT NULL,
            revoked_at TEXT NOT NULL
        );
    ");

    // Safe migration for pre-existing eurs.sqlite files lacking revenue columns
    $existingCols = [];
    foreach ($pdo->query('PRAGMA table_info(jobs)')->fetchAll() as $col) {
        $existingCols[] = (string) ($col['name'] ?? '');
    }
    $migrations = [
        'listing_plan' => "ALTER TABLE jobs ADD COLUMN listing_plan TEXT NOT NULL DEFAULT 'standard'",
        'featured' => 'ALTER TABLE jobs ADD COLUMN featured INTEGER NOT NULL DEFAULT 0',
        'featured_order_id' => "ALTER TABLE jobs ADD COLUMN featured_order_id TEXT NOT NULL DEFAULT ''",
        'featured_until' => "ALTER TABLE jobs ADD COLUMN featured_until TEXT NOT NULL DEFAULT ''",
    ];
    foreach ($migrations as $colName => $ddl) {
        if (!in_array($colName, $existingCols, true)) {
            $pdo->exec($ddl);
        }
    }

    $companyCount = (int) $pdo->query('SELECT COUNT(*) FROM companies')->fetchColumn();
    if ($companyCount === 0) {
        $companies = [
            [
                'slug' => 'harbor-financial',
                'name' => 'Harbor Financial',
                'initials' => 'HF',
                'accent_bg' => '#1E3A5F',
                'industry' => 'Financial Infrastructure',
                'headquarters' => 'San Francisco, CA',
                'size_label' => '180–240 employees',
                'founded' => '2021',
                'stage' => 'Series B',
                'tagline' => 'Treasury, settlement, and real-time ledger infrastructure for global software teams.',
                'about' => 'Harbor Financial builds programmable bank connectivity and multi-currency reconciliation software used by finance teams across North America and Europe.',
                'culture_highlights' => [
                    'Quarterly written planning with minimal standing meetings',
                    'Direct pairing between systems engineers and customer CFO teams',
                    'Full health, dental, and vision coverage plus 401(k) match',
                ],
                'image_url' => 'assets/images/company_harbor_fintech_1797681788931.jpg',
            ],
            [
                'slug' => 'northstar-design',
                'name' => 'Northstar Systems',
                'initials' => 'NS',
                'accent_bg' => '#334155',
                'industry' => 'Collaborative Software',
                'headquarters' => 'New York, NY',
                'size_label' => '90–130 employees',
                'founded' => '2022',
                'stage' => 'Series A',
                'tagline' => 'Spatial documentation and architectural review tools for distributed product teams.',
                'about' => 'Northstar Systems creates fast, keyboard-first software where designers, engineers, and researchers organize specs, prototypes, and decisions in one calm workspace.',
                'culture_highlights' => [
                    'Dedicated maker days every Wednesday with no internal calls',
                    'Design and engineering share product ownership from day one',
                    'Six weeks of paid time off including winter studio shutdown',
                ],
                'image_url' => 'assets/images/company_northstar_studio_1797681787952.jpg',
            ],
            [
                'slug' => 'helio-grid',
                'name' => 'Helio Grid Labs',
                'initials' => 'HG',
                'accent_bg' => '#0F4C5C',
                'industry' => 'Climate & Hardware',
                'headquarters' => 'Boston, MA',
                'size_label' => '140–190 employees',
                'founded' => '2020',
                'stage' => 'Series B',
                'tagline' => 'Grid-scale battery telemetry and automated dispatch controls for renewable energy.',
                'about' => 'Helio Grid Labs pairs rugged industrial firmware with cloud forecasting software so utilities and commercial sites can store and dispatch renewable power reliably.',
                'culture_highlights' => [
                    'Integrated hardware bench and software simulation lab in Boston',
                    'Comprehensive parental leave (18 weeks paid)',
                    'Relocation assistance for lab-based engineering and robotics jobs',
                ],
                'image_url' => 'assets/images/company_helio_lab_1797681788412.jpg',
            ],
            [
                'slug' => 'kestrel-health',
                'name' => 'Kestrel Health',
                'initials' => 'KH',
                'accent_bg' => '#1E40AF',
                'industry' => 'Clinical Software',
                'headquarters' => 'Remote (US & Canada)',
                'size_label' => '65–95 employees',
                'founded' => '2022',
                'stage' => 'Series A',
                'tagline' => 'Diagnostic scheduling and care-coordination tools built for independent clinics.',
                'about' => 'Kestrel Health reduces administrative overhead for specialty medical practices with reliable intake workflows, insurance verification, and clinician messaging.',
                'culture_highlights' => [
                    'Remote-first across North America with twice-yearly retreats',
                    'Home office setup budget of $2,000 for new hires',
                ],
                'image_url' => '',
            ],
            [
                'slug' => 'alder-security',
                'name' => 'Alder Security',
                'initials' => 'AS',
                'accent_bg' => '#1F2937',
                'industry' => 'Cloud Security',
                'headquarters' => 'Seattle, WA',
                'size_label' => '110–150 employees',
                'founded' => '2021',
                'stage' => 'Series B',
                'tagline' => 'Identity posture monitoring and least-privilege automation for cloud infrastructure.',
                'about' => 'Alder Security builds zero-noise access governance software that helps platform teams audit cloud permissions and rotate short-lived credentials cleanly.',
                'culture_highlights' => [
                    'Open-source friendly policies and paid maintainer time',
                    'Transparent compensation bands published on every job',
                ],
                'image_url' => '',
            ],
            [
                'slug' => 'fieldnote-data',
                'name' => 'Fieldnote Analytics',
                'initials' => 'FA',
                'accent_bg' => '#1D4ED8',
                'industry' => 'Data Tooling',
                'headquarters' => 'Austin, TX',
                'size_label' => '45–70 employees',
                'founded' => '2023',
                'stage' => 'Seed',
                'tagline' => 'Fast SQL notebooks and semantic metric catalogs for product and revenue analysts.',
                'about' => 'Fieldnote Analytics replaces fragile spreadsheet reporting with version-controlled metric definitions synchronized across dashboards and warehouses.',
                'culture_highlights' => [
                    'Small senior teams with rapid shipping cadence',
                    'Early employee equity grants with 10-year exercise windows',
                ],
                'image_url' => '',
            ],
        ];

        $insertCompany = $pdo->prepare(
            'INSERT INTO companies (slug, name, initials, accent_bg, industry, headquarters, size_label, founded, stage, tagline, about, culture_highlights, image_url)
             VALUES (:slug, :name, :initials, :accent_bg, :industry, :headquarters, :size_label, :founded, :stage, :tagline, :about, :culture_highlights, :image_url)'
        );

        foreach ($companies as $c) {
            $insertCompany->execute([
                ':slug' => $c['slug'],
                ':name' => $c['name'],
                ':initials' => $c['initials'],
                ':accent_bg' => $c['accent_bg'],
                ':industry' => $c['industry'],
                ':headquarters' => $c['headquarters'],
                ':size_label' => $c['size_label'],
                ':founded' => $c['founded'],
                ':stage' => $c['stage'],
                ':tagline' => $c['tagline'],
                ':about' => $c['about'],
                ':culture_highlights' => json_encode($c['culture_highlights']),
                ':image_url' => $c['image_url'],
            ]);
        }
    }

    $jobCount = (int) $pdo->query('SELECT COUNT(*) FROM jobs')->fetchColumn();
    if ($jobCount === 0) {
        $now = time();
        $jobs = [
            [
                'title' => 'Staff Frontend Engineer',
                'company' => 'Harbor Financial',
                'company_slug' => 'harbor-financial',
                'company_initials' => 'HF',
                'company_color' => '#1E3A5F',
                'department' => 'Engineering',
                'location' => 'San Francisco, CA',
                'work_mode' => 'Hybrid',
                'employment_type' => 'Full-time',
                'experience_level' => 'Staff',
                'salary_min' => 195000,
                'salary_max' => 235000,
                'currency' => 'USD',
                'summary' => 'Architect high-density ledger interfaces, multi-currency reconciliation workflows, and our shared component library.',
                'description' => 'Lead the technical direction of Harbor Financial\'s flagship treasury workspace used daily by corporate controllers and finance leaders across North America and Europe.',
                'responsibilities' => [
                    'Lead architecture for virtualized financial tables rendering tens of thousands of rows.',
                    'Evolve our accessible component system across web products.',
                    'Mentor senior engineers through crisp design documents and code reviews.',
                ],
                'qualifications' => [
                    '7+ years building production web applications with modern JavaScript/TypeScript.',
                    'Experience scaling data-heavy enterprise interfaces with keyboard accessibility.',
                ],
                'benefits' => [
                    'Series B equity package with annual refresher grants',
                    'Full health, dental, and vision coverage',
                    '$2,500 annual learning budget',
                ],
                'created_at' => gmdate('c', $now - 6 * 3600),
            ],
            [
                'title' => 'Senior Product Designer',
                'company' => 'Northstar Systems',
                'company_slug' => 'northstar-design',
                'company_initials' => 'NS',
                'company_color' => '#334155',
                'department' => 'Design',
                'location' => 'New York, NY',
                'work_mode' => 'Hybrid',
                'employment_type' => 'Full-time',
                'experience_level' => 'Senior',
                'salary_min' => 165000,
                'salary_max' => 195000,
                'currency' => 'USD',
                'summary' => 'Shape core editing, commenting, and review workflows for architectural documentation software.',
                'description' => 'Own end-to-end discovery, interaction prototypes, and high-craft visual execution for Northstar\'s core workspace canvas.',
                'responsibilities' => [
                    'Design clear navigation, document editing, and async review flows.',
                    'Partner closely with engineers during implementation to polish spacing and motion.',
                    'Conduct usability interviews and turn product signals into focused roadmaps.',
                ],
                'qualifications' => [
                    '5+ years designing complex web productivity tools.',
                    'Portfolio showing interaction rigor and strong typographic craft.',
                ],
                'benefits' => [
                    'Six weeks paid vacation plus December studio break',
                    'Comprehensive healthcare and wellness reimbursement',
                ],
                'created_at' => gmdate('c', $now - 86400),
            ],
            [
                'title' => 'Applied Forecasting Scientist',
                'company' => 'Helio Grid Labs',
                'company_slug' => 'helio-grid',
                'company_initials' => 'HG',
                'company_color' => '#0F4C5C',
                'department' => 'Data',
                'location' => 'Boston, MA',
                'work_mode' => 'Hybrid',
                'employment_type' => 'Full-time',
                'experience_level' => 'Staff',
                'salary_min' => 185000,
                'salary_max' => 225000,
                'currency' => 'USD',
                'summary' => 'Improve probabilistic weather, load, and electricity price forecasting powering autonomous battery dispatch.',
                'description' => 'Turn high-resolution meteorological streams and historical telemetry into calibrated production forecasts deciding when megawatt-scale battery systems charge and discharge.',
                'responsibilities' => [
                    'Research and deploy time-series forecasting models with reliable uncertainty bounds.',
                    'Build reproducible backtesting suites across seasonal weather regimes.',
                ],
                'qualifications' => [
                    '5+ years shipping probabilistic time-series models in Python.',
                    'Strong foundation in statistics or optimization.',
                ],
                'benefits' => [
                    '18 weeks paid parental leave',
                    'Conference travel and research compute budget',
                ],
                'created_at' => gmdate('c', $now - 2 * 86400),
            ],
            [
                'title' => 'Senior Backend Engineer, Identity Graph',
                'company' => 'Alder Security',
                'company_slug' => 'alder-security',
                'company_initials' => 'AS',
                'company_color' => '#1F2937',
                'department' => 'Engineering',
                'location' => 'Seattle, WA',
                'work_mode' => 'Hybrid',
                'employment_type' => 'Full-time',
                'experience_level' => 'Senior',
                'salary_min' => 180000,
                'salary_max' => 215000,
                'currency' => 'USD',
                'summary' => 'Design distributed Go services that evaluate cloud IAM permissions across AWS, GCP, and Kubernetes.',
                'description' => 'Scale ingestion throughput and policy query latency for Alder\'s identity graph engine while keeping false positives remarkably low.',
                'responsibilities' => [
                    'Build resilient Go microservices and PostgreSQL query pipelines.',
                    'Lead incident readiness reviews and improve observability.',
                ],
                'qualifications' => [
                    '5+ years building reliable backend services in Go, Rust, or Python.',
                    'Deep understanding of cloud IAM primitives.',
                ],
                'benefits' => [
                    'Published internal salary bands and equity refreshers',
                    'Paid time to contribute to open-source security tools',
                ],
                'created_at' => gmdate('c', $now - 3 * 86400),
            ],
            [
                'title' => 'Lead Product Manager, Care Workflows',
                'company' => 'Kestrel Health',
                'company_slug' => 'kestrel-health',
                'company_initials' => 'KH',
                'company_color' => '#1E40AF',
                'department' => 'Product',
                'location' => 'Remote, US',
                'work_mode' => 'Remote',
                'employment_type' => 'Full-time',
                'experience_level' => 'Lead',
                'salary_min' => 175000,
                'salary_max' => 210000,
                'currency' => 'USD',
                'summary' => 'Own roadmap strategy for clinic intake automation, EHR sync, and patient scheduling tools.',
                'description' => 'Guide a squad of six engineers and one designer to ship reliable scheduling and insurance verification workflows for specialty clinics across the United States.',
                'responsibilities' => [
                    'Define quarterly outcomes grounded in clinic operations metrics.',
                    'Coordinate rollouts with clinical onboarding specialists.',
                ],
                'qualifications' => [
                    '6+ years of B2B SaaS product management experience.',
                    'Strong analytical skills and comfort writing SQL queries.',
                ],
                'benefits' => [
                    'Fully remote job across US and Canadian time zones',
                    '$2,000 home office ergonomics budget',
                ],
                'created_at' => gmdate('c', $now - 4 * 86400),
            ],
            [
                'title' => 'Analytics Engineer',
                'company' => 'Fieldnote Analytics',
                'company_slug' => 'fieldnote-data',
                'company_initials' => 'FA',
                'company_color' => '#1D4ED8',
                'department' => 'Data',
                'location' => 'Austin, TX',
                'work_mode' => 'Remote',
                'employment_type' => 'Full-time',
                'experience_level' => 'Mid',
                'salary_min' => 135000,
                'salary_max' => 162000,
                'currency' => 'USD',
                'summary' => 'Model canonical warehouse schemas, metric definitions, and customer-facing SQL templates.',
                'description' => 'Build Fieldnote\'s internal data platform and create reference modeling patterns used by enterprise analytics teams.',
                'responsibilities' => [
                    'Maintain clean dbt models over Snowflake and BigQuery telemetry.',
                    'Design automated data quality checks and schema monitors.',
                ],
                'qualifications' => [
                    '3+ years in analytics or data engineering with advanced SQL.',
                    'Hands-on experience with dbt and Git workflows.',
                ],
                'benefits' => [
                    'Seed-stage equity with 10-year exercise window',
                    'Remote-first flexibility across US time zones',
                ],
                'created_at' => gmdate('c', $now - 5 * 86400),
            ],
            [
                'title' => 'Strategic Finance Manager',
                'company' => 'Harbor Financial',
                'company_slug' => 'harbor-financial',
                'company_initials' => 'HF',
                'company_color' => '#1E3A5F',
                'department' => 'Finance',
                'location' => 'San Francisco, CA',
                'work_mode' => 'Hybrid',
                'employment_type' => 'Full-time',
                'experience_level' => 'Senior',
                'salary_min' => 160000,
                'salary_max' => 190000,
                'currency' => 'USD',
                'summary' => 'Partner with executive leadership on unit economics modeling, board reporting, and pricing strategy.',
                'description' => 'Own our rolling 24-month operating model, monthly variance reviews, and payment-rail margin analysis as Harbor expands internationally.',
                'responsibilities' => [
                    'Own our rolling operating model and quarterly board materials.',
                    'Collaborate with sales operations on territory capacity planning.',
                ],
                'qualifications' => [
                    '4–6 years in strategic finance, FP&A, or technology banking.',
                    'Strong modeling rigor paired with practical SQL proficiency.',
                ],
                'benefits' => [
                    'Competitive base salary plus meaningful equity',
                    '401(k) match and quarterly team offsites',
                ],
                'created_at' => gmdate('c', $now - 6 * 86400),
            ],
            [
                'title' => 'Design Engineer',
                'company' => 'Northstar Systems',
                'company_slug' => 'northstar-design',
                'company_initials' => 'NS',
                'company_color' => '#334155',
                'department' => 'Design',
                'location' => 'Remote, US / EU',
                'work_mode' => 'Remote',
                'employment_type' => 'Full-time',
                'experience_level' => 'Mid',
                'salary_min' => 148000,
                'salary_max' => 180000,
                'currency' => 'USD',
                'summary' => 'Bridge design exploration and production code to elevate motion, canvas polish, and accessibility.',
                'description' => 'Build interactive prototypes in code, maintain crisp UI primitives, and tune interaction responsiveness across desktop and tablet screens.',
                'responsibilities' => [
                    'Prototype new spatial workspace concepts directly in code.',
                    'Maintain accessible focus handling and keyboard shortcuts.',
                ],
                'qualifications' => [
                    '3+ years shipping polished frontend applications.',
                    'Sharp eye for typography, alignment, and contrast.',
                ],
                'benefits' => [
                    'Remote-first with flexible regional overlap',
                    'Six weeks paid annual time off',
                ],
                'created_at' => gmdate('c', $now - 7 * 86400),
            ],
            [
                'title' => 'Embedded Systems Engineer',
                'company' => 'Helio Grid Labs',
                'company_slug' => 'helio-grid',
                'company_initials' => 'HG',
                'company_color' => '#0F4C5C',
                'department' => 'Engineering',
                'location' => 'Boston, MA',
                'work_mode' => 'On-site',
                'employment_type' => 'Full-time',
                'experience_level' => 'Mid',
                'salary_min' => 145000,
                'salary_max' => 178000,
                'currency' => 'USD',
                'summary' => 'Build reliable Rust and C firmware for edge battery controllers in grid-scale solar installations.',
                'description' => 'Stream sub-second inverter telemetry and execute safe charge/discharge schedules even during intermittent network connectivity.',
                'responsibilities' => [
                    'Write deterministic firmware targeting embedded Linux and ARM MCUs.',
                    'Implement secure OTA update pipelines.',
                ],
                'qualifications' => [
                    '3+ years embedded software experience with Linux or RTOS.',
                    'Practical knowledge of Modbus, CAN bus, or MQTT.',
                ],
                'benefits' => [
                    'Relocation package to Boston',
                    'Equity awards linked to clean energy milestones',
                ],
                'created_at' => gmdate('c', $now - 8 * 86400),
            ],
            [
                'title' => 'Enterprise Account Executive',
                'company' => 'Alder Security',
                'company_slug' => 'alder-security',
                'company_initials' => 'AS',
                'company_color' => '#1F2937',
                'department' => 'Sales',
                'location' => 'Remote, US',
                'work_mode' => 'Remote',
                'employment_type' => 'Full-time',
                'experience_level' => 'Senior',
                'salary_min' => 145000,
                'salary_max' => 185000,
                'currency' => 'USD',
                'summary' => 'Manage full-cycle technical security evaluations with Fortune 1000 cloud platform teams.',
                'description' => 'Lead consultative evaluations alongside dedicated solutions engineers to help security leaders close least-privilege gaps quickly.',
                'responsibilities' => [
                    'Manage enterprise opportunities from technical discovery through renewal.',
                    'Maintain accurate forecasts and account plans.',
                ],
                'qualifications' => [
                    '5+ years closing six-figure B2B infrastructure or security deals.',
                    'Comfort engaging CISOs and engineering leadership.',
                ],
                'benefits' => [
                    'Uncapped commission structure with accelerator tiers',
                    'Dedicated SDR and solutions engineering pairing',
                ],
                'created_at' => gmdate('c', $now - 9 * 86400),
            ],
        ];

        $insertJob = $pdo->prepare(
            'INSERT INTO jobs (owner_id, title, company, company_slug, company_initials, company_color, department, location, work_mode, employment_type, experience_level, salary_min, salary_max, currency, summary, description, responsibilities, qualifications, benefits, status, apply_url, listing_plan, featured, featured_order_id, featured_until, created_at, updated_at)
             VALUES (NULL, :title, :company, :company_slug, :company_initials, :company_color, :department, :location, :work_mode, :employment_type, :experience_level, :salary_min, :salary_max, :currency, :summary, :description, :responsibilities, :qualifications, :benefits, :status, :apply_url, :listing_plan, :featured, :featured_order_id, :featured_until, :created_at, :updated_at)'
        );

        foreach ($jobs as $idx => $j) {
            $isFeatured = $idx < 2 ? 1 : 0;
            $insertJob->execute([
                ':title' => $j['title'],
                ':company' => $j['company'],
                ':company_slug' => $j['company_slug'],
                ':company_initials' => $j['company_initials'],
                ':company_color' => $j['company_color'],
                ':department' => $j['department'],
                ':location' => $j['location'],
                ':work_mode' => $j['work_mode'],
                ':employment_type' => $j['employment_type'],
                ':experience_level' => $j['experience_level'],
                ':salary_min' => $j['salary_min'],
                ':salary_max' => $j['salary_max'],
                ':currency' => $j['currency'],
                ':summary' => $j['summary'],
                ':description' => $j['description'],
                ':responsibilities' => json_encode($j['responsibilities']),
                ':qualifications' => json_encode($j['qualifications']),
                ':benefits' => json_encode($j['benefits']),
                ':status' => 'open',
                ':apply_url' => '',
                ':listing_plan' => $isFeatured ? 'featured' : 'standard',
                ':featured' => $isFeatured,
                ':featured_order_id' => $isFeatured ? 'SEED-FEATURED-' . ($idx + 1) : '',
                ':featured_until' => $isFeatured ? gmdate('Y-m-d', $now + 30 * 86400) : '',
                ':created_at' => $j['created_at'],
                ':updated_at' => $j['created_at'],
            ]);
        }
    }
}
