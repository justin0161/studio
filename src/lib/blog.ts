import type { TopicId } from "@/lib/content/types";
/**
 * Blog posts: practical advice for small business websites. Write from experience and common
 * sense. No made-up statistics or quotes; if a fact needs a source, link to it or leave it out.
 */
export type BlogPost = {
  slug: string;
  title: string;
  description: string;
  /** YYYY-MM-DD */
  published: string;
  readMinutes: number;
  intro: string;
  sections: { heading: string; paragraphs: string[]; list?: string[] }[];
  topic?: TopicId;
  related?: string[];
};

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "small-business-website-checklist",
    title: "What every small business website needs: a simple checklist",
    description: "A plain-English checklist of what a small business website needs to win customers: clear words, contact details, proof, photos and the basics of being found.",
    published: "2026-12-09",
    readMinutes: 6,
    topic: "start",
    related: ["/blog/what-pages-should-a-small-business-website-have", "/blog/website-launch-checklist", "/blog/how-to-get-your-business-on-google", "/websites-for"],
    intro: "Most small business websites don't need to be clever. They need to answer a visitor's questions quickly and make it easy to get in touch. Here's what to check, in the order visitors notice it.",
    sections: [
      {
        heading: "1. Say what you do, and where, in the first line",
        paragraphs: [
          "Someone landing on your homepage should know within a few seconds what you do and whether you serve their area. \"Dog grooming in Leeds, from puppy trims to full grooms\" beats \"Welcome to our website\" every time.",
          "Use the words your customers would use. If people search for \"plumber\", say plumber, not \"heating and water solutions\".",
        ],
      },
      {
        heading: "2. Make it easy to get in touch",
        paragraphs: ["Every page should have a clear way to contact you. Put it at the top of the page and again at the bottom."],
        list: [
          "A phone number people can tap on a mobile",
          "An email address or an enquiry form",
          "Your opening hours",
          "Your address and a map, if customers visit you",
        ],
      },
      {
        heading: "3. Give each service its own page",
        paragraphs: [
          "A single \"Services\" page with a long list is hard to read and hard for search engines to understand. A page for each main service, with what's included, who it's for and roughly what it costs, answers questions before they're asked.",
          "It also gives you more chances to be found. Someone searching for \"boiler servicing\" is more likely to land on a page about boiler servicing.",
        ],
      },
      {
        heading: "4. Show proof",
        paragraphs: [
          "People want to know others have used you and been happy. Real reviews from real customers, photos of your work, and any qualifications or memberships all help.",
          "Never invent reviews or numbers. It's against consumer law in the UK, and customers can usually tell.",
        ],
      },
      {
        heading: "5. Use real photos where you can",
        paragraphs: [
          "Photos of you, your team, your premises and your work build trust faster than anything else. Good stock photos are fine for filling gaps, but swap in your own as soon as you can.",
          "Keep image files reasonably small so pages load quickly on a phone.",
        ],
      },
      {
        heading: "6. Check it on a phone",
        paragraphs: ["Many of your visitors will be on a mobile. Open your site on your own phone and check that the text is readable without zooming, buttons are easy to tap, and the phone number works when you tap it."],
      },
      {
        heading: "7. Cover the basics for Google",
        paragraphs: ["You don't need to be an expert to get the basics right."],
        list: [
          "Give every page a clear title and a short description",
          "Use headings that describe what's on the page",
          "Describe your photos in their alt text",
          "Set up a free Google Business Profile with the same name, address and phone number as your website",
          "Ask happy customers to leave a review",
        ],
      },
      {
        heading: "8. Keep it up to date",
        paragraphs: ["Old prices, last year's opening hours or a closed branch on your website cost you customers. Put a reminder in your calendar to check your site every few months."],
      },
      {
        heading: "The short version",
        paragraphs: [
          "Say what you do and where. Make contacting you easy. Give each service a page. Show real proof and real photos. Check it on a phone, cover the Google basics, and keep it current.",
          "If you'd rather not start from a blank page, Work Office App builds a website with all of this in place from one sentence about your business, and you can change anything afterwards.",
        ],
      },
    ],
  },
];

export function blogPost(slug: string): BlogPost | undefined {
  return BLOG_POSTS.find((p) => p.slug === slug);
}
