import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { getPayload } from 'payload'
import type { CaseStudy } from '../src/payload-types'

// Usage: pnpm exec tsx scripts/seed-case-studies.mts [--apply]
const dirname = path.dirname(fileURLToPath(import.meta.url))
dotenv.config({ path: path.resolve(dirname, '../.env') })

function richTextParagraph(text: string): CaseStudy['challenge'] {
  return {
    root: {
      type: 'root',
      direction: 'ltr',
      format: '',
      indent: 0,
      version: 1,
      children: [
        {
          type: 'paragraph',
          direction: 'ltr',
          format: '',
          indent: 0,
          version: 1,
          children: [
            {
              type: 'text',
              detail: 0,
              format: 0,
              mode: 'normal',
              style: '',
              text,
              version: 1,
            },
          ],
        },
      ],
    },
  }
}

const caseStudies = [
  {
    title: 'Creating a Clearer Online Ordering Journey for a Neighborhood Cafe',
    slug: 'sample-neighborhood-cafe-online-ordering',
    executiveSummary:
      'Illustrative sample only. A fictional neighborhood café organizes its menu and ordering information so customers can more easily browse offerings, place orders, and ask about catering.',
    featuredImage: 29,
    clientName: 'Fictional neighborhood café (illustrative sample)',
    industry: 'Food service and hospitality',
    engagementType: 'Website and digital customer journey',
    projectDuration: 'Illustrative 8-week engagement',
    challenge: richTextParagraph(
      'The fictional café relied on a mix of social posts, menu files, and website pages to explain its offerings. Customers using phones had to move between sources to find current menu details, ordering options, and catering information. The café wanted a more coherent path from discovering its menu to placing an order or contacting the team, without adding unnecessary complexity for staff who maintain the content.',
    ),
    objectives: [
      { objective: 'Make menu and ordering information easier to find on mobile.' },
      { objective: 'Separate everyday ordering from catering inquiries.' },
      { objective: 'Create a simple way to review customer interactions.' },
    ],
    approach: richTextParagraph(
      "The work began with a review of the cafe's customer-facing pages and the steps visitors took to reach ordering and catering information. Content was grouped by customer intent, with clear links to the cafe's existing ordering service. The design emphasized readable menu sections, straightforward navigation, and visible contact options, while keeping the content model simple enough for the cafe team to maintain.",
    ),
    execution: richTextParagraph(
      'The menu and key business details were reorganized into a mobile-friendly page structure. Calls to action directed customers to the appropriate ordering or catering path, and the team received a repeatable content checklist for future menu updates. Basic event definitions were documented for outbound ordering clicks and catering form submissions so the fictional business could review the journey over time.',
    ),
    results: [
      {
        metric: 'Menu discovery',
        value:
          'Illustrative outcome: customers have a more direct route to current menu and ordering information.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Catering inquiries',
        value:
          'Illustrative outcome: catering requests are separated from everyday order questions.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 5,
  },
  {
    title: 'Turning a Technical Product Catalog into a Better B2B Inquiry Path',
    slug: 'sample-industrial-supplier-product-catalog',
    executiveSummary:
      'Illustrative sample only. A fictional industrial supplier restructures a dense product catalog and makes specification details and sales inquiries easier for business buyers to navigate.',
    featuredImage: 48,
    clientName: 'Fictional industrial equipment supplier (illustrative sample)',
    industry: 'Industrial manufacturing and distribution',
    engagementType: 'Catalog information architecture and lead generation',
    projectDuration: 'Illustrative 12-week engagement',
    challenge: richTextParagraph(
      'The fictional supplier served buyers with different technical requirements, but its catalog had grown into a collection of difficult-to-navigate pages and documents. Visitors were unsure which products matched their needs or what information to include when contacting sales. Internal teams also lacked a consistent process for maintaining product descriptions and directing inquiries to the right people.',
    ),
    objectives: [
      { objective: 'Organize product information around buyer tasks and product families.' },
      { objective: 'Make specifications and supporting documents easier to locate.' },
      { objective: 'Improve the quality and routing of sales inquiries.' },
    ],
    approach: richTextParagraph(
      'The team mapped the catalog against common buyer questions and grouped products into a clearer hierarchy. Each priority product page was designed to surface essential specifications, compatible applications, and relevant documentation before presenting a focused inquiry action. Search-friendly page structures and a shared content template were included so future catalog additions could follow the same conventions.',
    ),
    execution: richTextParagraph(
      'Product categories and page templates were reorganized, with clearer cross-links between related equipment and supporting materials. The inquiry form was revised to collect only useful qualification details and route submissions by product family. The supplier team received guidance for maintaining specifications and reviewing form submissions without creating a separate process for every product.',
    ),
    results: [
      {
        metric: 'Catalog usability',
        value:
          'Illustrative outcome: buyers can move from a product family to relevant specifications with fewer navigation steps.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Inquiry handling',
        value:
          'Illustrative outcome: product context is captured more consistently for sales follow-up.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 6,
  },
  {
    title: 'Clarifying Course Discovery for a Continuing Education Provider',
    slug: 'sample-continuing-education-course-discovery',
    executiveSummary:
      'Illustrative sample only. A fictional continuing education provider brings course details, audience guidance, and enrollment steps into a more consistent digital journey.',
    featuredImage: 35,
    clientName: 'Fictional continuing education provider (illustrative sample)',
    industry: 'Education and professional training',
    engagementType: 'Course discovery and enrollment funnel',
    projectDuration: 'Illustrative 10-week engagement',
    challenge: richTextParagraph(
      'The fictional provider offered programs for several audiences, but course information was spread across pages with different structures and inconsistent descriptions. Prospective learners could not easily compare schedules, prerequisites, and enrollment steps. Staff also spent time answering routine questions that could have been addressed with clearer course pages and more visible guidance.',
    ),
    objectives: [
      { objective: 'Give each course a consistent and scannable information structure.' },
      { objective: 'Help learners understand prerequisites and next steps.' },
      { objective: 'Make enrollment actions and inquiry options easy to find.' },
    ],
    approach: richTextParagraph(
      'The course catalog was organized around learner intent, with a reusable page structure for audience, learning goals, schedule, prerequisites, and enrollment details. The content plan prioritized plain-language descriptions and clear distinctions between programs. Calls to action were selected to match the learner’s readiness, allowing visitors to enroll or ask for guidance without competing messages.',
    ),
    execution: richTextParagraph(
      'Priority course pages were rewritten and aligned to the shared template. Navigation and filtering labels were simplified, and enrollment links were placed next to the information learners need to make a decision. The provider also received a content checklist for keeping dates, prerequisites, and program details current across future course launches.',
    ),
    results: [
      {
        metric: 'Course comparison',
        value:
          'Illustrative outcome: prospective learners can review comparable course details in a consistent format.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Enrollment guidance',
        value:
          'Illustrative outcome: enrollment and inquiry steps are easier to distinguish across programs.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 7,
  },
  {
    title: 'Making Digital Giving Easier for a Community Nonprofit',
    slug: 'sample-community-nonprofit-digital-giving',
    executiveSummary:
      'Illustrative sample only. A fictional community nonprofit simplifies its donation journey and campaign information to help supporters understand how to contribute.',
    featuredImage: 64,
    clientName: 'Fictional community nonprofit (illustrative sample)',
    industry: 'Nonprofit and community services',
    engagementType: 'Donation journey and campaign measurement',
    projectDuration: 'Illustrative 9-week engagement',
    challenge: richTextParagraph(
      'The fictional nonprofit communicated its programs and donation opportunities through several pages and campaign channels. Supporters had difficulty understanding which initiatives needed help, how donations would be used, and what to do after selecting a contribution. The organization also wanted a clearer view of which campaign links brought visitors to its giving pages, while keeping the donation process respectful and easy to complete.',
    ),
    objectives: [
      { objective: 'Explain priority programs and giving options more clearly.' },
      { objective: 'Reduce friction between a campaign message and the donation action.' },
      { objective: 'Establish consistent campaign link and measurement conventions.' },
    ],
    approach: richTextParagraph(
      'The team reviewed the supporter journey from campaign content to donation confirmation, then organized the giving information around the questions supporters are likely to ask. The plan emphasized transparent descriptions, accessible calls to action, and a straightforward path to the nonprofit’s existing donation platform. Measurement focused on useful campaign attribution rather than collecting unnecessary personal information.',
    ),
    execution: richTextParagraph(
      'Donation and program pages were reorganized with clearer explanations of each initiative and a consistent contribution action. Campaign links received a shared naming convention, and the nonprofit was provided with a lightweight checklist for reviewing source traffic and completed donation events. The work also documented content ownership for keeping program descriptions and giving instructions up to date.',
    ),
    results: [
      {
        metric: 'Giving information',
        value:
          'Illustrative outcome: supporters can more readily understand the purpose and destination of each giving option.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Campaign review',
        value:
          'Illustrative outcome: staff have a more consistent basis for comparing campaign visits and donation actions.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 8,
  },
  {
    title: 'Streamlining Quote Requests for a Local Home Services Team',
    slug: 'sample-home-services-quote-request-journey',
    executiveSummary:
      'Illustrative sample only. A fictional home services company clarifies service-area information and improves the path from a website visit to a useful quote request.',
    featuredImage: 53,
    clientName: 'Fictional residential home services company (illustrative sample)',
    industry: 'Residential home services',
    engagementType: 'Lead qualification and website conversion',
    projectDuration: 'Illustrative 7-week engagement',
    challenge: richTextParagraph(
      'The fictional company received inquiries through calls, email, and a general contact form, but requests often lacked the details needed to determine service fit. Visitors could not quickly confirm service coverage or what information to provide. The team wanted to make the next step clearer for customers and reduce avoidable back-and-forth during initial follow-up.',
    ),
    objectives: [
      { objective: 'Make service coverage and service categories easier to understand.' },
      { objective: 'Collect the minimum useful details for an initial quote review.' },
      { objective: 'Set clear expectations after a request is submitted.' },
    ],
    approach: richTextParagraph(
      'The work mapped the customer path from selecting a service to submitting a request. Service pages were organized around common customer needs, while the inquiry form was designed to capture service type, location, and preferred contact method without asking for unnecessary information. Confirmation messaging was planned to explain what happens next and when a customer should expect a response.',
    ),
    execution: richTextParagraph(
      'Priority service pages received clearer coverage details and direct links to a structured request form. Form fields and labels were revised, and submission confirmation copy was added to set expectations. The team documented a simple intake review process so requests could be routed and followed up consistently.',
    ),
    results: [
      {
        metric: 'Service-area clarity',
        value:
          'Illustrative outcome: visitors can check coverage before beginning a quote request.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Request quality',
        value:
          'Illustrative outcome: submissions capture more consistent context for an initial response.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 9,
  },
  {
    title: 'Building a More Helpful Follow-Up Journey for an Advisory Firm',
    slug: 'sample-advisory-firm-lead-follow-up',
    executiveSummary:
      'Illustrative sample only. A fictional independent advisory firm aligns its website inquiries and educational follow-up so prospective clients receive clearer next steps.',
    featuredImage: 32,
    clientName: 'Fictional independent advisory firm (illustrative sample)',
    industry: 'Financial and professional services',
    engagementType: 'Website conversion and lead nurture',
    projectDuration: 'Illustrative 11-week engagement',
    challenge: richTextParagraph(
      'The fictional advisory firm offered several services to individuals and small businesses, but its website did not clearly distinguish the needs each service addressed. Visitors who submitted a general inquiry received inconsistent follow-up, and educational content was not well connected to relevant next steps. The firm needed a clearer experience while ensuring that public information remained appropriately general and was reviewed by its internal team.',
    ),
    objectives: [
      { objective: 'Help visitors identify the advisory service relevant to their situation.' },
      { objective: 'Connect educational content with appropriate inquiry paths.' },
      { objective: 'Create a repeatable and reviewable follow-up process.' },
    ],
    approach: richTextParagraph(
      'The engagement organized service information by audience and common planning needs, then reviewed the path from educational content to an inquiry. Content was kept informational and subject to the firm’s internal review, avoiding individualized financial guidance. Follow-up steps were designed to acknowledge the inquiry, clarify what information would be useful, and direct people to an appropriate conversation with the firm.',
    ),
    execution: richTextParagraph(
      'Service pages were reorganized with clearer audience descriptions and links to relevant educational resources. Inquiry forms and confirmation messages were aligned to those paths, and a documented follow-up checklist helped the team apply a consistent response process. Content review responsibilities and update checkpoints were recorded for future maintenance.',
    ),
    results: [
      {
        metric: 'Service discovery',
        value:
          'Illustrative outcome: visitors have clearer routes between their needs and the firm’s service descriptions.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
      {
        metric: 'Inquiry follow-up',
        value:
          'Illustrative outcome: staff can use a shared process to acknowledge and route new inquiries.',
        context: 'Fictional sample scenario; not a verified client outcome.',
      },
    ],
    displayOrder: 10,
  },
]

async function main() {
  const { default: config } = await import('../src/payload.config')
  const payload = await getPayload({ config })

  try {
    const current = await payload.find({
      collection: 'case-studies',
      limit: 1,
      depth: 0,
      draft: true,
      overrideAccess: true,
    })
    const existing = await payload.find({
      collection: 'case-studies',
      where: { slug: { in: caseStudies.map(({ slug }) => slug) } },
      limit: caseStudies.length + 1,
      depth: 0,
      draft: true,
      overrideAccess: true,
    })
    const media = await payload.find({
      collection: 'media',
      where: { id: { in: caseStudies.map(({ featuredImage }) => featuredImage) } },
      limit: caseStudies.length + 1,
      depth: 0,
      overrideAccess: true,
    })

    if (existing.totalDocs > 0) {
      throw new Error(
        `Case study slugs already exist: ${existing.docs.map(({ slug }) => slug).join(', ')}`,
      )
    }
    if (media.totalDocs !== caseStudies.length) {
      throw new Error(`Expected ${caseStudies.length} featured images, found ${media.totalDocs}.`)
    }
    const invalidImages = media.docs.filter(
      (image) => typeof image.mimeType !== 'string' || !image.mimeType.startsWith('image/'),
    )
    if (invalidImages.length > 0) {
      throw new Error(
        `Featured media must be images. Invalid media IDs: ${invalidImages.map(({ id }) => id).join(', ')}`,
      )
    }

    console.log(`Existing case studies: ${current.totalDocs}`)
    console.log(`Prepared ${caseStudies.length} illustrative records as published.`)
    console.log(
      JSON.stringify(
        caseStudies.map(({ title, slug, featuredImage, displayOrder }) => ({
          title,
          slug,
          featuredImage,
          displayOrder,
          status: 'published',
        })),
        null,
        2,
      ),
    )

    if (!process.argv.includes('--apply')) {
      console.log('Inspection only. Pass --apply to create the 6 published records.')
      return
    }

    const created = []
    for (const caseStudy of caseStudies) {
      const { displayOrder, ...data } = caseStudy
      const record = await payload.create({
        collection: 'case-studies',
        data: {
          ...data,
          status: 'published',
          publishedAt: new Date().toISOString(),
          displayOrder,
        },
        draft: false,
        overrideAccess: true,
      })
      created.push({ id: record.id, slug: record.slug, status: record.status })
      console.log(`Created published case study ${record.slug} (${record.id}).`)
    }

    const verification = await payload.find({
      collection: 'case-studies',
      where: { slug: { in: caseStudies.map(({ slug }) => slug) } },
      limit: caseStudies.length + 1,
      depth: 1,
      draft: true,
      overrideAccess: true,
    })
    const verified = verification.docs.filter(
      (record) => record.status === 'published' && typeof record.featuredImage === 'object',
    )
    if (created.length !== caseStudies.length || verified.length !== caseStudies.length) {
      throw new Error(
        `Verification failed: expected 6 published case studies with images; created ${created.length}, verified ${verified.length}.`,
      )
    }

    console.log(`Verified ${verified.length} published records with featured images.`)
    console.log(JSON.stringify(created, null, 2))
  } finally {
    await payload.destroy()
  }
}

main().catch((error: unknown) => {
  console.error('Case study seeding failed:', error)
  process.exitCode = 1
})
