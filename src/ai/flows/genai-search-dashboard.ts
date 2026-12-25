'use server';
/**
 * @fileOverview A GenAI flow for intelligent global search within the admin dashboard.
 *
 * - searchDashboard - A function that interprets natural language queries for dashboard navigation and data retrieval.
 * - GenAISearchDashboardInput - The input type for the searchDashboard function.
 * - GenAISearchDashboardOutput - The return type for the searchDashboard function.
 */

import {generateText} from '@/ai/claude';
import {BRAND} from '@/lib/brand';

// Market-specific prompt fragments. MA is the original Moroccan company list,
// verbatim; CA swaps in the Canadian insurers of the demo deployment.
// (Not exported: 'use server' files may only export async functions.)
const SEARCH_MARKET_MA = {
  companyList: 'Allianz, RMA, Sanlam, Wafa, ATLANTA, CP, Fès RMA, Fès ATLANTASANAD, Fès Sanlam',
  exampleCompanyA: 'Sanlam',
  exampleCompanyB: 'ATLANTA',
};

const SEARCH_MARKET_CA = {
  companyList:
    'Intact Assurance, Desjardins Assurances, Aviva Canada, TD Assurance, belairdirect, Wawanesa, Co-operators, Allstate Canada',
  exampleCompanyA: 'Intact Assurance',
  exampleCompanyB: 'Desjardins Assurances',
};

const SEARCH_MARKET = BRAND.market === 'CA' ? SEARCH_MARKET_CA : SEARCH_MARKET_MA;

export type GenAISearchDashboardInput = { query: string };
export type GenAISearchDashboardOutput = { suggestedAction: string };

export async function searchDashboard({ query }: GenAISearchDashboardInput): Promise<GenAISearchDashboardOutput> {
  const { text } = await generateText({
    label: 'search-dashboard',
    effort: 'low',
    maxTokens: 4000,
    prompt: `You are an intelligent assistant for an admin dashboard called DashFlow Admin.
Your goal is to interpret natural language queries from an administrator and suggest the most relevant action or information within the dashboard.
The dashboard has the following main sections:
- "Tableau de bord" (Dashboard): For an overview of metrics and general status.
- "Dossiers" (Folders): For managing documents, projects, or organized data.
- "Utilisateurs" (Users): For managing user accounts, permissions, and profiles.
- "Compagnies" (Companies): For managing client companies.
  - Specific companies include: ${SEARCH_MARKET.companyList}.

Based on the user's query, provide a clear, concise natural language suggestion for the most relevant action.
If the query clearly points to a specific section or company, suggest navigating there.
If the query implies a search for data, describe what would be searched.

Here are some examples:
User Query: "Show me all active users"
Suggested Action: "Navigate to the Users section to view and manage active users."

User Query: "Where can I find reports for ${SEARCH_MARKET.exampleCompanyA}?"
Suggested Action: "Navigate to the Companies section, then select ${SEARCH_MARKET.exampleCompanyA} to view its specific reports."

User Query: "Dashboard overview"
Suggested Action: "Navigate to the Tableau de bord section for a general overview."

User Query: "Help me find invoices"
Suggested Action: "Searching for invoices across all accessible sections. Consider refining your query for specific companies or date ranges."

User Query: "I need to add a new client"
Suggested Action: "Navigate to the Companies section to add a new client."

User Query: "What's the status of ${SEARCH_MARKET.exampleCompanyB}'s accounts?"
Suggested Action: "Navigate to the Companies section, then select ${SEARCH_MARKET.exampleCompanyB} to review its account status."

Now, interpret the following query:

User Query: "${query}"

Answer with the suggested action only: one or two sentences, no label and no quotation marks.`,
  });
  return { suggestedAction: text.trim() };
}
