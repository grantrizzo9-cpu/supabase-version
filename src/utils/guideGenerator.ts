export function generateGuide(referrer: string | null) {
  const referrerLink = referrer 
    ? `https://rizzosai.com/?ref=${referrer}` 
    : `https://rizzosai.com/`;

  return `
==========================================================
   THE ULTIMATE AI AFFILIATE BLUEPRINT (2026 EDITION)
==========================================================

Welcome to the future of affiliate marketing. 

You've just taken the first step towards building a 
high-performance online asset. This guide is designed 
to show you exactly how to leverage AI and extreme 
performance to dominate your niche.

1. THE SPEED ADVANTAGE
In 2026, speed is everything. Google's algorithms 
now prioritize user experience above all else. If 
your site takes more than 1 second to load, you're 
losing 50% of your potential traffic. Rizzosai's 
NVMe infrastructure ensures you're always in the 
green.

2. AI CONTENT VELOCITY
The biggest bottleneck in affiliate marketing is 
content creation. With Rizzosai's AI Content Tools, 
you can generate:
- SEO-optimized blog posts in seconds.
- High-converting ad copy.
- Full niche websites from a single prompt.

3. YOUR SPECIAL RECOMMENDATION
To get the most out of your journey, we highly 
recommend starting with the platform that made 
this guide possible.

Use this exclusive link to get started with a 
special advantage:
${referrerLink}

4. NEXT STEPS
- Sign up for a Rizzosai account.
- Use the AI Website Builder to launch your first site.
- Connect your domain and start generating content.

The internet is moving fast. Don't get left behind.

To your success,
The Rizzosai Team
==========================================================
`;
}
