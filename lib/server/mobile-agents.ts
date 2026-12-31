import { z } from "zod"
import { SUBSCRIPTION_INCLUDED_AGENTS } from "../subscription-agent-catalog"
import { buildLeadMagnetContentBrief } from "../lead-magnet-workflow"
import { buildNurtureContentBrief } from "../nurture-workflow"
import { buildEmailCampaignContentBrief } from "../email-campaign-workflow"
import { buildOutreachContentBrief } from "../outreach-workflow"
import { buildProductCreatorContentBrief } from "../product-creator-workflow"
import { buildSeoContentBrief } from "../seo-workflow"

const base = {
  businessName: z.string().trim().min(2).max(120),
  tone: z.enum(["professional","friendly","confident","educational","conversational"]),
}
const text = (limit = 500) => z.string().trim().min(3).max(limit)
const standard = { ...base, audience: text() }
const offer = text().optional()
const email = {
  ...standard, sequenceLength: z.enum(["3","5","7"]), objective: text(100),
  keyMessage: text(100), offer, constraints: text(45).optional(),
}

function tool<T extends z.ZodObject>(schema: T, build: (input: z.output<T>) => unknown) {
  return {
    schema: z.toJSONSchema(schema),
    prepare(input: unknown) {
      const result = schema.safeParse(input)
      return result.success ? build(result.data) : null
    },
  }
}
const tools = {
  "content-agent": tool(z.strictObject({
    ...standard, goal: text(), channel: z.enum(["social","website","email","blog","advertisement"]), offer,
  }), input => input),
  "lead-magnet-agent": tool(z.strictObject({
    ...standard, type: z.enum(["checklist","quick-guide","worksheet","planner","email-course"]),
    problem: text(90), desiredOutcome: text(90), offer,
  }), buildLeadMagnetContentBrief),
  "email-campaign-agent": tool(z.strictObject({
    ...email, campaignType: z.enum(["promotion","launch","announcement","educational","event"]),
  }), buildEmailCampaignContentBrief),
  "nurture-agent": tool(z.strictObject({
    ...email, objective: text(65), keyMessage: text(65), campaignType: z.enum(["welcome","onboarding","follow-up","retention","re-engagement"]),
  }), buildNurtureContentBrief),
  "outreach-agent": tool(z.strictObject({
    ...base, prospectDescription: text(), stage: z.enum(["first-contact","follow-up","objection-response"]),
    channel: z.enum(["email","linkedin","social-dm"]),
    relationship: z.enum(["cold-relevant","warm-intro","existing-conversation"]),
    objective: z.enum(["quick-audit","intro-call","send-details","continue-conversation"]),
    knownContext: text(100).optional(), objection: text(100).optional(), offer,
  }), buildOutreachContentBrief),
  "seo-agent": tool(z.strictObject({
    ...standard, pageType: z.enum(["service-page","homepage","location-page","blog-post","product-page"]),
    objective: z.enum(["qualified-leads","local-visibility","organic-traffic","bookings","sales"]),
    topic: text(120), location: text(80).optional(), offer,
  }), buildSeoContentBrief),
  "product-creator-agent": tool(z.strictObject({
    ...standard, productType: z.enum(["digital-download","service-package","course","membership","physical-product"]),
    concept: text(40), customerOutcome: text(40), deliverables: text(40),
    pricePositioning: text(300).optional(), constraints: text(20).optional(),
  }), buildProductCreatorContentBrief),
}
export const mobileCatalog = SUBSCRIPTION_INCLUDED_AGENTS.map(({slug, name}) => ({
  slug, name, form: tools[slug].schema,
}))
export function mobileBrief(body: unknown) {
  const result = z.strictObject({ agent: z.string(), fields: z.record(z.string(), z.string()) }).safeParse(body)
  if (!result.success) return null
  const agent = mobileCatalog.find(a => a.slug === result.data.agent)
  return agent ? tools[agent.slug].prepare(result.data.fields) : null
}
