# **OpenMetric — MVP Guide (v0.1)**

**Tagline:** Your data. Your insights. Your decisions.

**URL:** `/intelligence`

**Product type:** Public, universal, browser-based data analytics platform.

**MVP architecture:** Local-first browser analytics with no server-side dataset database or mandatory authentication. The optional Gemini-powered Ask your data feature uses a server route for question planning; records and calculated results stay in the browser.

## **1. What is OpenMetric?**

A public, universal data analytics platform that allows anyone to transform their data into useful statistics, visualizations, and insights.

It can serve:

- Business owners analyzing sales.
- Runners tracking performance.
- Students analyzing grades.
- Individuals managing budgets.
- Marketers analyzing website traffic.
- Anyone working with structured data.

**No mandatory categories. No technical knowledge required. No account required.**

## **2. Core user experience**

The main workflow:

**Import → Organize → Analyze → Discover → Export**

Users import or create a dataset, explore it, generate visualizations, discover patterns, and export their results.

## **3. Complete application pages**

The MVP should have **25 pages/routes**, organized into seven sections.

### **3.1 Main pages**

| # | Page              | URL                                            |
| - | ----------------- | ---------------------------------------------- |
| 1 | Intelligence Home | `/intelligence`                                |
| 2 | My Datasets       | `/intelligence/datasets`                       |
| 3 | Analytics Studio  | `/intelligence/datasets/[datasetId]/analytics` |
| 4 | My Projects       | `/intelligence/projects`                       |

### **3.2 Dataset management**

| # | Page                | URL                                         |
| - | ------------------- | ------------------------------------------- |
| 5 | Create Dataset      | `/intelligence/datasets/new`                |
| 6 | Import Dataset      | `/intelligence/import`                      |
| 7 | Dataset Details     | `/intelligence/datasets/[datasetId]`        |
| 8 | Edit Dataset Schema | `/intelligence/datasets/[datasetId]/schema` |

### **3.3 Analytics Studio**

Each dataset has five analysis views.

| #  | Page           | URL                                                 |
| -- | -------------- | --------------------------------------------------- |
| 9  | Overview       | `/intelligence/datasets/[datasetId]/analytics`      |
| 10 | Data Explorer  | `/intelligence/datasets/[datasetId]/explorer`       |
| 11 | Visualizations | `/intelligence/datasets/[datasetId]/visualizations` |
| 12 | Statistics     | `/intelligence/datasets/[datasetId]/statistics`     |
| 13 | Insights       | `/intelligence/datasets/[datasetId]/insights`       |

### **3.4 Data Tools**

| #  | Page                    | URL                                          |
| -- | ----------------------- | -------------------------------------------- |
| 14 | All Data Tools          | `/intelligence/tools`                        |
| 15 | Percentage Calculator   | `/intelligence/tools/percentage-calculator`  |
| 16 | Statistical Calculator  | `/intelligence/tools/statistical-calculator` |
| 17 | Unit Converter          | `/intelligence/tools/unit-converter`         |
| 18 | Running Pace Calculator | `/intelligence/tools/pace-calculator`        |

The Statistical Calculator should initially include average, standard deviation, correlation, regression, and related calculations. Other calculators can become individual pages later.

### **3.5 Templates and sample datasets**

| #  | Page                    | URL                                      |
| -- | ----------------------- | ---------------------------------------- |
| 19 | Templates Library       | `/intelligence/templates`                |
| 20 | Template Details        | `/intelligence/templates/[templateSlug]` |
| 21 | Explore Sample Datasets | `/intelligence/explore`                  |

### **3.6 Projects and reports**

| #  | Page            | URL                                  |
| -- | --------------- | ------------------------------------ |
| 22 | Project Details | `/intelligence/projects/[projectId]` |
| 23 | Reports         | `/intelligence/reports`              |

### **3.7 Supporting pages**

| #  | Page                      | URL                     |
| -- | ------------------------- | ----------------------- |
| 24 | Help and Documentation    | `/intelligence/help`    |
| 25 | Privacy and Data Handling | `/intelligence/privacy` |

**Implementation note:** These are 25 logical routes, not 25 independent applications. Reuse layouts, components, and workspace navigation. The Analytics Studio should share one dataset context across its five views.

## **4. Main application sections**

| Section          | Purpose                              |
| ---------------- | ------------------------------------ |
| Home             | Upload, create, and explore datasets |
| My Datasets      | Manage locally saved datasets        |
| Analytics Studio | Main analysis workspace              |
| Data Tools       | Standalone calculators               |
| Templates        | Ready-made dataset structures        |
| Explore Datasets | Public sample datasets               |
| My Projects      | Organize datasets and reports        |

## **5. Dataset management**

Support four ways to start:

- Upload CSV, XLSX, or JSON.
- Create a dataset manually.
- Paste tabular data.
- Start from a template.

### **Dynamic fields**

Users can freely create and customize fields.

Examples:

| Running dataset | Sales dataset |
| --------------- | ------------- |
| Date            | Date          |
| Distance (km)   | Product       |
| Duration        | Quantity      |
| Pace            | Revenue       |

Support text, numbers, currency, percentages, dates, durations, categories, booleans, URLs, and custom units.

OpenMetric should automatically suggest field types based on column names and actual values. Users can override those suggestions.

**Never require users to select an industry or category.**

### **Dataset operations**

- Rename and duplicate datasets.
- Edit records and schemas.
- Search and filter datasets.
- Delete datasets.
- Export datasets.
- Organize datasets into projects.

## **6. Analytics Studio**

Every dataset gets five analysis areas:

1. **Overview:** KPIs, summaries, recommended charts, and observations.
2. **Data Explorer:** Interactive table, search, sorting, filtering, and editing.
3. **Visualizations:** Build and customize charts.
4. **Statistics:** Descriptive statistics and numerical analysis.
5. **Insights:** Trends, unusual values, comparisons, and patterns.

### **Automatic profiling**

Calculate:

- Minimum, maximum, average, and median.
- Sum and standard deviation.
- Missing values and duplicates.
- Unique and frequent values.
- Date ranges and distributions.

### **Data cleaning**

Allow users to:

- Remove duplicates.
- Handle missing values.
- Rename columns.
- Change field types.
- Filter and sort records.
- Split and merge columns.
- Correct inconsistent values.

## **7. Visualizations**

Use **Apache ECharts as the single visualization library**.

Support:

- Bar and grouped bar.
- Line and area.
- Pie and donut.
- Scatter and bubble.
- Histogram and box plot.
- Heatmap and treemap.
- Radar.
- Funnel and Sankey.
- Geographic visualizations.

### **Chart builder**

Users should configure:

- Chart type.
- X-axis and Y-axis.
- Grouping.
- Aggregation.
- Filters.
- Sorting.
- Labels and appearance.

Include automatic chart recommendations based on field types and dataset characteristics.

Charts should support tooltips, zooming, legends, fullscreen, and PNG/SVG exports.

## **8. Statistics and insights**

Provide useful calculations:

- Mean, median, and mode.
- Variance and standard deviation.
- Quartiles and percentiles.
- Correlation and covariance.
- Linear regression.
- Outlier detection.

Automatically identify:

- Highest and lowest values.
- Increasing and decreasing trends.
- Category contributions.
- Unusual observations.
- Period comparisons.
- Relationships between variables.

Keep insights calculation-based and verifiable in the MVP. AI-generated analysis can come later.

## **9. Data Tools**

Provide independent tools that work without importing datasets.

Initial tools:

- Percentage calculator.
- Average calculator.
- Standard deviation.
- Correlation calculator.
- Regression calculator.
- Unit converter.
- Date difference.
- Percentage growth.
- Profit margin.
- Running pace.
- Budget analyzer.
- Data table generator.

Give each tool its own SEO-friendly page where useful. The initial MVP can group related calculations into the Statistical Calculator.

## **10. Templates and sample datasets**

Initial templates:

- Running Tracker.
- Personal Budget.
- Sales Tracker.
- Website Analytics.
- Student Grades.
- Workout Tracker.
- Habit Tracker.
- Inventory Tracker.
- Reading Tracker.
- Project Tracker.

Templates are optional starting points. Users can customize everything.

Provide synthetic sample datasets so visitors can explore OpenMetric immediately.

## **11. Export and reports**

| Output   | Formats         |
| -------- | --------------- |
| Datasets | CSV, XLSX, JSON |
| Charts   | PNG, SVG        |
| Reports  | PDF             |

PDF reports can include KPIs, charts, statistics, observations, and selected data tables.

Users should be able to choose which report sections to include.

## **12. Technical architecture**

Local-first application with optional Gemini question planning

| Responsibility | Technology                |
| -------------- | ------------------------- |
| Framework      | Next.js + React           |
| Language       | TypeScript                |
| Visualization  | Apache ECharts            |
| Analytics      | DuckDB-Wasm               |
| CSV            | Papa Parse                |
| Excel          | SheetJS                   |
| Data tables    | TanStack Table            |
| Large tables   | TanStack Virtual          |
| Local storage  | IndexedDB                 |
| State          | Zustand                   |
| Validation     | Zod                       |
| Hosting        | Existing Google Cloud Run |

### **How data works**

- Files are processed inside the browser.
- DuckDB-Wasm handles analytical queries.
- IndexedDB saves datasets locally.
- ECharts renders visualizations.
- Exports are generated and downloaded directly.
- Ask your data sends the user's question and up to 12 recent chat messages to Gemini for grounded answer generation and follow-up context. For a total-record-count question, OpenMetric retrieves the exact count from the local overview and sends only that evidence item so Gemini can phrase the response. Other requests may send field IDs/names/types to the planner. Prior assistant messages may include aggregate calculation results. The dataset dashboard shares one local analysis context with Overview and Ask your data: the profile, calculated observations, and chart recommendations. For direct calculation questions, the browser validates the returned plan and executes it against local records; final answers stay in the browser. For open-ended advice, the browser sends the field schema and a bounded evidence bundle from that same overview context, including numeric profiles and recommended low-cardinality aggregate breakdowns, for cited findings and recommendations. Broad advice does not require the user to choose a metric. Raw row-level records are never sent.

No server-side dataset database or authentication is necessary. AI is unavailable unless `GEMINI_API_KEY` is configured on the server.

**Privacy:** Dataset rows and direct calculation answers stay on the user's device. Ask your data sends the current question and can send up to 12 recent chat messages to support follow-ups, including prior aggregate calculation summaries. Depending on the request, it also sends field IDs/names/types or bounded aggregate summaries and category labels; total-record-count questions send only the exact count retrieved from local overview evidence. Raw row-level records are never sent, and chat history is not persisted by OpenMetric. Google may use unpaid-tier prompts to improve services and may have them reviewed by people; paid-tier requests are not used to improve products but may be retained temporarily for safety and security. Do not include confidential details in questions or datasets used for advice. Keep the key server-side, configure provider quotas, and apply production rate limits.

**Ask your data scope:** The dataset dashboard presents Ask your data as a floating, dismissible chat widget with an in-memory conversation. Natural questions receive a conversational response; when the analytics planner cannot make a safe exact calculation plan, the question falls through to a general Gemini answer grounded in the local analysis evidence when relevant. Total-record-count questions retrieve the exact locally profiled count for a grounded Gemini answer. Exact supported calculations use local sums, averages, counts, distinct counts, minimums, maximums, category breakdowns, date grouping by day/week/month/year, and up to three simple filters. Broad prompts can request evidence-backed advice without naming a metric. It does not execute generated SQL or edit data. Answers that require unavailable dataset evidence or an unavailable Gemini service explain the limitation instead of fabricating results.

## **13. Development priorities**

| Phase | Deliverable                                       |
| ----- | ------------------------------------------------- |
| 1     | Application layout, navigation, and local storage |
| 2     | Import engine and dynamic schema                  |
| 3     | Data Explorer and cleaning                        |
| 4     | Statistics and profiling                          |
| 5     | ECharts visualization engine                      |
| 6     | Analytics Studio and insights                     |
| 7     | Templates and Data Tools                          |
| 8     | Projects, reports, and export                     |
| 9     | Help, privacy, testing, optimization, and launch  |

Build shared functionality first, then connect it to the 25 routes.

## **14. Defer until later**

Don't complicate the MVP with:

- General-purpose AI agents, automatic AI data edits, or unrestricted generated SQL.
- User accounts.
- Cloud synchronization.
- Public dashboard sharing.
- Team collaboration.
- Scheduled reporting.
- External API integrations.
- Predictive machine learning.

These can be introduced when the product demonstrates demand.

## **15. MVP completion criteria**

A visitor should be able to:

1. Open OpenMetric without registering.
2. Import any supported dataset.
3. Automatically detect and customize fields.
4. Inspect and clean records.
5. Generate statistics.
6. Receive chart recommendations.
7. Build interactive visualizations.
8. Discover useful patterns.
9. Save work locally.
10. Organize datasets into projects.
11. Generate reports.
12. Export datasets and visualizations.
13. Access templates and sample datasets.
14. Use standalone data tools.
15. Navigate all supporting pages.
16. Optionally ask natural-language questions about a dataset, with Gemini planning and the browser calculating the answer locally.

**Final direction:** Build OpenMetric as an independent, modular, local-first analytics subsystem within your existing Calsiter Turborepo. Keep it category-independent; the optional Gemini integration must not move dataset storage or calculations to the server.

The target is **25 logical pages, one reusable analytics engine, one visualization system, and zero required backend services.**


For navigation menus, it must have its own sidebar instead of our main sidebar. 