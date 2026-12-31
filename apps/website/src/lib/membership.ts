export const MEMBERSHIP_PLANS = [
  {id:"free", name:"Free", subtitle:"Explore FlowOS before requesting research access.", tone:"blue", price:"Free access", items:["Platform documentation","Request access to a research workspace","Verified account and mandatory MFA","Research governance boundary"], action:"Request access"},
  {id:"professional", name:"Professional", subtitle:"For quantitative researchers and ML practitioners.", tone:"violet", price:"Pricing on request", items:["Planned advanced research analytics","Model registry and comparison","Personal saved views and watchlists","Protected research inference"], action:"Request plan details"},
  {id:"enterprise", name:"Enterprise", subtitle:"For multidisciplinary research organizations.", tone:"mint", price:"Pricing on request", items:["Planned organization workspaces","Team administration and RBAC","Governance evidence and audit","MLOps and research monitoring"], action:"Discuss enterprise"},
  {id:"custom", name:"Custom", subtitle:"For institutional integration requirements.", tone:"blue", price:"Custom quote", items:["Integration planning","Identity and access requirements","Operational and security review","Tailored implementation scope"], action:"Contact us"},
] as const;
export const INQUIRY_PLANS = MEMBERSHIP_PLANS.filter(p=>p.id!=="free");
export type InquiryPlan = "professional" | "enterprise" | "custom";
export type InquiryCycle = "monthly" | "annual";
export type InquiryStatus = "submitted" | "reviewed" | "declined" | "withdrawn";
export type Inquiry = {inquiry_id:string;plan:InquiryPlan;cycle:InquiryCycle;status:InquiryStatus;created_at_utc:string;updated_at_utc:string};
