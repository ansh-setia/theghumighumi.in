import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import { MapPin, ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import SEO from "@/components/SEO";

const MOCK_BLOGS = {
  "how-to-convince-parents-for-college-trip": {
    title: "How to Convince Your Parents for a College Trip | Ghumi Ghumi",
    headline: "How to convince your parents for a college trip (without lying to them)",
    metaDescription: "Parents said no to your college trip? Here's what actually works — how to address their real concerns, what to show them, and how Ghumi Ghumi makes it easier to get a yes.",
    location: "Student Advice • North India",
    heroImg: "/og-blog-parents.jpg",
    sideImg: "/og-blog-parents.jpg",
    datePublished: "2026-09-07",
    intro: [
      "Your friends have been planning the trip for two weeks. The hotel is almost full. And your parents just said no.",
      "If this is you — you're not alone. A lot of college students in India face the same problem. Parents aren't trying to ruin your plans. They have real concerns: who you're going with, how safe it is, who's responsible if something goes wrong, and whether you'll actually be okay.",
      "The good news is that most of those concerns can be addressed. Here's what actually works."
    ],
    sections: [
      {
        heading: "Understand what they're actually worried about",
        paragraphs: [
          "Before you make your case, figure out what the specific concern is. It's usually one of these:"
        ],
        bullets: [
          "They don't know who's organising the trip",
          "They're worried about overnight travel, especially for girls",
          "They don't trust that the accommodation is safe or legitimate",
          "They're concerned there's no adult or responsible person in charge",
          "They've heard a bad story about student trips going wrong"
        ],
        afterParagraphs: [
          "Once you know which one it is, you can actually address it — instead of just repeating \"I'll be fine, I'm not a kid anymore.\""
        ]
      },
      {
        heading: "Show them the plan, not just the destination",
        paragraphs: [
          "The biggest mistake students make is leading with where they're going. Parents don't care about Shimla or Kasol or Bir. They care about what happens when you're there.",
          "Show them:"
        ],
        bullets: [
          "The full itinerary — day by day, what's happening and when",
          "Where you're staying — the actual hotel or hostel name and address",
          "How you're getting there — bus, volvo, private cab — and who's driving",
          "Who else is going — names, from which college",
          "Who is in charge — is there a trip leader or organiser?",
          "How to reach you — your number, the trip organiser's number, emergency contacts"
        ],
        afterParagraphs: [
          "A plan on paper is ten times more convincing than \"we've figured it all out, trust me.\""
        ]
      },
      {
        heading: "If you're travelling with an organised group — use that",
        paragraphs: [
          "One of the easiest ways to get a yes from parents is to travel with an organised student travel platform rather than planning everything yourself.",
          "When a legitimate company is running the trip, parents have something real to look at: a website, a trip itinerary, a trip leader who's accountable, a way to contact someone if something goes wrong.",
          "Ghumi Ghumi organises student trips specifically with this mind. Parents can access trip details, the itinerary, and trip leader information through the Parent Portal — not to track you, but so they have enough information to feel comfortable saying yes.",
          "A lot of students have told us this was the thing that finally got their parents on board — not the destination, not the price, but the fact that someone organised and accountable was running the trip."
        ],
        linkCta: {
          text: "See upcoming student trips →",
          url: "/trips"
        }
      },
      {
        heading: "Have the conversation properly — don't ambush them",
        paragraphs: [
          "Don't bring it up the night before the trip, or in front of friends, or when they're stressed about something else.",
          "Pick a calm moment. Sit down. Show them the plan. Answer their questions honestly. And if they say no the first time, ask them what specifically would make them more comfortable — and actually try to address it.",
          "Parents who feel heard are a lot more likely to change their mind than parents who feel like they're being pressured."
        ]
      },
      {
        heading: "For female students — a note",
        paragraphs: [
          "If you're a girl and your parents are especially concerned about overnight travel or travelling without family, the organised group model helps a lot. Being able to say \"there's a certified trip leader, the group is all verified students, and my parents can see the itinerary and trip leader details\" is a very different conversation from \"I'm going with friends, we'll figure it out.\"",
          "It doesn't solve every situation. But for a lot of families, it's the difference between a no and a yes."
        ],
        linkCta: {
          text: "How Ghumi Ghumi handles safety →",
          url: "/safety"
        }
      }
    ],
    faqs: [
      {
        q: "My parents are okay with day trips but not overnight. What should I do?",
        a: "Start with a day trip — it builds trust. Ghumi Ghumi runs day-out trips to destinations like Kasauli that are designed specifically for students who need to be back before their hostel curfew. Once your parents see how organised it is, overnight trips become an easier conversation."
      },
      {
        q: "My parents want to speak to someone from the trip organiser. Is that possible with Ghumi Ghumi?",
        a: "Yes. Reach out to us directly and we can speak to your parents if that helps. Our contact details are on the website."
      },
      {
        q: "How do I show my parents the Ghumi Ghumi Parent Portal?",
        a: "Once you register for a trip, you can share the Parent Portal link with your parents. They'll be able to see the trip details, itinerary, and trip leader information from there."
      }
    ]
  },
  "college-trips-from-chandigarh": {
    title: "Best College Trips from Chandigarh | Student Weekend Getaways | Ghumi Ghumi",
    ogTitle: "Best College Trips from Chandigarh | Ghumi Ghumi",
    headline: "Best college trips from Chandigarh — destinations, budgets, and what to expect",
    metaDescription: "Planning a college trip from Chandigarh? Here are the best destinations for student groups — distances, budgets, and what makes each one worth it.",
    location: "Chandigarh • Weekend Getaways",
    heroImg: "/og-blog-chandigarh.jpg",
    sideImg: "/og-blog-chandigarh.jpg",
    datePublished: "2026-09-07",
    intro: [
      "Chandigarh is one of the best cities in India to be a college student who wants to travel. Shimla is 2 hours away. Kasauli is 1.5 hours. Manali is 7 hours. Kasol, Bir-Billing, McLeodganj — all reachable over a weekend without burning half your semester budget.",
      "Here's a no-nonsense breakdown of the best college trips from Chandigarh — what each destination is actually like, how much it costs, and what kind of trip it suits."
    ],
    sections: [
      {
        heading: "1. Shimla + Kufri — the classic overnight trip",
        subtext: "Distance from Chandigarh: ~115 km / ~2 hours",
        paragraphs: [
          "Shimla is the go-to for a reason. It's close enough that you're not spending half the trip travelling, and it has enough to do that a 2-day itinerary fills up naturally: Mall Road, Kufri views, local food, a night out with your group.",
          "Kufri, just 16 km from Shimla, is where most student groups end up spending the afternoon — horse riding, views of the snow peaks on a clear day, and the kind of cold that makes you glad you packed a jacket.",
          "Best for: First overnight trip, mixed groups, anyone whose parents are comfortable with a properly organised trip.",
          "Budget: From ₹3,499 per person with transport, stay, and meals included on a Ghumi Ghumi trip."
        ],
        linkCta: {
          text: "See the Shimla-Kufri student trip →",
          url: "/trips/shimla-kufri-2d-1n"
        }
      },
      {
        heading: "2. Kasauli — the easy day out",
        subtext: "Distance from Chandigarh: ~65 km / ~1.5 hours",
        paragraphs: [
          "Kasauli is for when you want to get out of the city for a day without the logistics of an overnight trip. It's a small, calm hill station — pine forests, the Gilbert Trail, old colonial architecture, and enough chai stalls to keep a group of students going for a full day.",
          "Because Kasauli has a visitor curfew after sunset, it naturally works as a day trip — which also makes it the easiest one to get parental approval for.",
          "Best for: First-time student trips, groups where some members can't do overnight travel, anyone with a hostel curfew.",
          "Budget: From ₹1,899 per person on a Ghumi Ghumi day out."
        ],
        linkCta: {
          text: "See the Kasauli Day Out →",
          url: "/trips/kasauli-day-out-27-sep"
        }
      },
      {
        heading: "3. Manali — the big one",
        subtext: "Distance from Chandigarh: ~310 km / ~7-8 hours",
        paragraphs: [
          "Manali is the trip every Chandigarh student talks about eventually. Rohtang Pass, Old Manali cafes, river crossings, the chaos of Mall Road, the cold that surprises you even in summer — it's a proper adventure that needs at least 3-4 days to do properly.",
          "It's a longer journey and a bigger commitment than Shimla or Kasauli, which means it needs more planning, a bigger budget, and parents who are comfortable with the group going further from home.",
          "Best for: Groups that have already done a shorter trip together, longer college breaks, final year trips.",
          "Budget: ₹5,000-₹9,000 per person for 3-4 days depending on accommodation and inclusions."
        ]
      },
      {
        heading: "4. Kasol — for the ones who want something different",
        subtext: "Distance from Chandigarh: ~280 km / ~6-7 hours",
        paragraphs: [
          "Kasol has become one of the most popular student destinations in North India over the last few years — and not because of the scenery alone. It's the vibe: the Parvati River, the Israeli cafes, the trails to Kheerganga, the feeling of being somewhere genuinely different.",
          "It's best done as a 3-day trip minimum. The journey is long but comfortable by overnight bus — most students leave Friday night and return Sunday night, spending Saturday and Sunday in Kasol and Kheerganga.",
          "Best for: Groups that want something more offbeat, students who like trekking, longer weekends.",
          "Budget: ₹4,000-₹7,000 per person for 3 days depending on trek and stay."
        ]
      },
      {
        heading: "5. Bir Billing — for the adventure seekers",
        subtext: "Distance from Chandigarh: ~260 km / ~5-6 hours",
        paragraphs: [
          "Bir Billing is the paragliding capital of India — and for college students who want more than a hill station walk, it's one of the best trips from Chandigarh. You take off from Billing at 2,400 metres and land in Bir. It takes about 20-30 minutes and costs around ₹2,500-₹3,500 for a tandem flight.",
          "Outside paragliding, Bir itself is a pleasant Tibetan settlement with good cafes, monasteries, and the kind of slow pace that's a genuine break from city life.",
          "Best for: Adventure-focused groups, students who want more than sightseeing, anyone who's been wanting to try paragliding.",
          "Budget: ₹4,500-₹8,000 per person for 2-3 days including paragliding."
        ]
      },
      {
        heading: "6. McLeodganj + Dharamshala — culture and mountains",
        subtext: "Distance from Chandigarh: ~240 km / ~5 hours",
        paragraphs: [
          "McLeodganj sits above Dharamshala and is one of the most visited destinations from Chandigarh for a reason: it's beautiful, culturally interesting, has great food, and is close enough for a weekend trip without feeling rushed.",
          "The Triund Trek is the highlight for most student groups — a 9 km trail that takes you above the treeline to a ridge with views of the Dhauladhar range. It's challenging but doable in a day.",
          "Best for: Groups that want a mix of culture, food, and light trekking, anyone who hasn't been to Himachal before.",
          "Budget: ₹4,000-₹6,500 per person for 2-3 days."
        ]
      },
      {
        heading: "How to make any of these trips actually happen",
        paragraphs: [
          "The two things that stop most college trips from actually happening are logistics and parents.",
          "On the logistics side: planning transport, stay, food, and activities separately for a group of 10-15 people is genuinely complicated — and someone always ends up doing all the work while everyone else just shows up.",
          "On the parents side: a lot of students — especially girls — face real pushback at home about overnight travel, staying somewhere unfamiliar, or travelling without a responsible adult in the group.",
          "Ghumi Ghumi is built specifically to solve both problems. We organise student trips with certified trip leaders, structured itineraries, and an optional Parent Portal so parents have the information they need to feel comfortable saying yes."
        ],
        multiLinks: [
          { text: "See all upcoming student trips →", url: "/trips" },
          { text: "How we handle safety →", url: "/safety" }
        ]
      }
    ],
    faqs: [
      {
        q: "What is the cheapest college trip from Chandigarh?",
        a: "Kasauli is the most affordable — a organised day out starts from ₹1,899 per person including transport and a trip leader. For overnight trips, Shimla-Kufri starts from ₹3,499 per person including transport, stay, and meals."
      },
      {
        q: "Which college trip from Chandigarh is best for a first-time trip with friends?",
        a: "Kasauli for a day trip or Shimla-Kufri for an overnight trip. Both are close, well-connected, and easy to navigate as a first group trip."
      },
      {
        q: "Are these trips suitable for girls whose parents are strict about overnight travel?",
        a: "Yes — Ghumi Ghumi organises structured group trips with certified trip leaders and offers a Parent Portal so parents can access trip details and trip leader information. Many female students have used this to get parental approval for overnight trips. For students who can only do day trips, Kasauli is a great option."
      }
    ]
  },
  "safe-trips-for-female-students-india": {
    title: "Safe Trips for Female Students in India | Organised Group Travel | Ghumi Ghumi",
    ogTitle: "Safe Trips for Female Students in India | Ghumi Ghumi",
    headline: "Safe trips for female students in India — what actually makes a trip safer, and what to look for",
    metaDescription: "Planning a trip as a female student in India? Here's how organised group travel works, what to look for in a trip, and how to address your parents' concerns before you go.",
    location: "Student Safety • All India",
    heroImg: "/og-blog-female-safety.jpg",
    sideImg: "/og-blog-female-safety.jpg",
    datePublished: "2026-09-07",
    intro: [
      "A lot of female college students in India want to travel with friends but face extra hurdles — parents who aren't comfortable with overnight trips, concerns about safety, or just not knowing which travel options are actually trustworthy.",
      "This post is for students in that situation. Not generic travel advice for adult women solo travellers — specifically for college students travelling in groups, often for the first time, navigating both the trip and the conversation at home."
    ],
    sections: [
      {
        heading: "What makes a student trip safer — and what doesn't",
        paragraphs: [
          "\"Safe\" is one of those words that gets used a lot in travel marketing without meaning much. So let's be specific about what actually reduces risk on a student group trip."
        ],
        subsections: [
          {
            subheading: "Things that genuinely help:",
            bullets: [
              "A certified trip leader who is accountable for the group — not just a friend who \"organised\" the WhatsApp group",
              "A structured itinerary so everyone knows where they're going and when",
              "Verified accommodation — an actual hotel or hostel with a name, address, and booking confirmation, not a random place found on the day",
              "Emergency contact available throughout the trip — someone who picks up the phone if something goes wrong",
              "A group of known, verified students — not strangers you met through a travel forum"
            ]
          },
          {
            subheading: "Things that don't help as much as people think:",
            bullets: [
              "A very large group — bigger isn't always safer, especially if there's no one actually responsible for it",
              "\"We'll figure it out when we get there\" planning — unplanned trips create situations that planned trips avoid",
              "Relying on a group chat instead of an actual emergency contact or trip leader"
            ]
          }
        ]
      },
      {
        heading: "The parent conversation — what actually works",
        paragraphs: [
          "For most female students, the bigger challenge isn't the trip itself — it's getting permission to go.",
          "Parents who say no to overnight travel usually have specific concerns, not a blanket objection to travel. The most common ones:"
        ],
        bullets: [
          "They don't know who's running the trip",
          "They don't know where you're staying",
          "They're worried there's no responsible adult in the group",
          "They've heard about things going wrong on student trips"
        ],
        afterParagraphs: [
          "Each of these can be addressed — but only if you address the actual concern, not just repeat \"it'll be fine.\"",
          "Showing parents a real itinerary, a verified accommodation, a trip leader's name and contact, and a way to reach the organiser if something happens — that's the conversation that moves the needle."
        ],
        linkCta: {
          text: "How to convince your parents for a college trip →",
          url: "/blog/how-to-convince-parents-for-college-trip"
        }
      },
      {
        heading: "How Ghumi Ghumi approaches female student safety",
        paragraphs: [
          "Ghumi Ghumi organises student group trips with certified trip leaders, structured itineraries, and verified accommodation. The Parent Portal is an optional feature students can share with their parents — it gives them access to the trip details, itinerary, and trip leader information.",
          "It's not a tracking tool. It's a transparency tool — designed to give parents enough information to feel comfortable, without turning the trip into something uncomfortable for the student.",
          "A lot of our female travellers have told us that sharing the Parent Portal with their parents was what finally got them a yes — not because their parents could monitor them, but because they could see who was responsible and what the plan was."
        ],
        linkCta: {
          text: "See how the Parent Portal works →",
          url: "/safety"
        }
      },
      {
        heading: "What to check before booking any student trip",
        paragraphs: [
          "Whether you book with Ghumi Ghumi or anyone else, here's what to verify before you pay:"
        ],
        bullets: [
          "Is there a named, contactable person running the trip — not just a WhatsApp number?",
          "Is the accommodation confirmed in advance with a real address?",
          "Is there a written itinerary you can share with your parents?",
          "Is there an emergency contact number for the duration of the trip?",
          "Are there real reviews or testimonials from students who've done the trip before?"
        ],
        afterParagraphs: [
          "If the answer to most of these is no — it doesn't mean the trip won't be fine. But it means you're taking on more risk than you need to."
        ]
      },
      {
        heading: "Destinations that work well for female student groups from North India",
        paragraphs: [
          "For student groups from Chandigarh and surrounding areas:"
        ],
        bullets: [
          "Kasauli — easy day trip, calm destination, no overnight stay needed",
          "Shimla + Kufri — popular overnight trip, well-connected, good infrastructure",
          "McLeodganj — cultural, safe reputation, good for a first overnight group trip",
          "Bir Billing — adventure focus, smaller crowds, good for groups that want something different from the usual hill stations"
        ],
        linkCta: {
          text: "See current student trips from Chandigarh →",
          url: "/trips"
        }
      }
    ],
    faqs: [
      {
        q: "Is it safe for female college students to travel in groups in India?",
        a: "Group travel with a structured itinerary, verified accommodation, and a certified trip leader is significantly safer than unplanned travel. The key is knowing who is accountable for the group and having an emergency contact in place. Ghumi Ghumi organises student trips specifically with this structure."
      },
      {
        q: "How do I get my parents to approve an overnight trip?",
        a: "Show them the plan — the itinerary, accommodation details, trip leader information, and a contact number for the organiser. If you're travelling with Ghumi Ghumi, the Parent Portal lets your parents access this information directly. For parents who aren't comfortable with overnight trips yet, starting with a day trip builds trust."
      },
      {
        q: "Does Ghumi Ghumi organise trips only for female students?",
        a: "No — Ghumi Ghumi organises co-ed student group trips. Many of our travellers are female students travelling with a mixed friend group. The Parent Portal and trip leader structure is designed to give parents confidence regardless of the group's composition."
      }
    ]
  },
  "kasauli": {
    title: "Kasauli Day Out from Chandigarh — What to Expect (Honest Student Take)",
    subtitle: "What Kasauli is actually like, what to do, and why it works perfectly as a college day out — even if your parents are strict about overnight trips.",
    metaDescription: "Planning a Kasauli day trip from Chandigarh? Here's what the place is actually like, what to do, and why it works perfectly as a college day out — even if your parents are strict about overnight trips.",
    location: "Kasauli, Himachal Pradesh",
    heroImg: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80",
    sideImg: "https://images.unsplash.com/photo-1578592391689-0e3d1a1b52b9?auto=format&fit=crop&w=800&q=80",
    stats: [
      { value: "1.5h", label: "From CHD" },
      { value: "1927m", label: "Altitude" },
      { value: "₹1,899", label: "Day Trip" }
    ],
    tripSlug: "kasauli-day-out-27-sep",
    tripCta: "See the Kasauli Day Out trip →",
    intro: [
      "Kasauli doesn't look like much on the map. It's a small hill station in Himachal — quieter than Shimla, less crowded than Manali, not the kind of place that goes viral on Instagram every other week.",
      "That's actually why it works so well for a college day trip."
    ],
    sections: [
      {
        heading: "Getting there from Chandigarh",
        content: "It's about 1.5 to 2 hours by road depending on traffic. Close enough that you're not spending half the day just travelling. Far enough that it genuinely feels like you've escaped."
      },
      {
        heading: "What's actually there",
        intro: "The main things to do in Kasauli:",
        items: [
          { title: "Gilbert Nature Trail", desc: "An easy walk through pine and oak forest. It's peaceful, it's pretty, and it doesn't require any trekking experience. Good for a group that just wants to walk, talk, and take decent photos without it feeling like a workout." },
          { title: "Manki Point", desc: "The highest point in Kasauli. Views of the Shivalik hills and, on a clear day, parts of Chandigarh. Worth the walk up." },
          { title: "Christ Church and the cantonment area", desc: "Old colonial architecture, quiet lanes, the kind of place that looks good in photos without trying too hard." },
          { title: "The market", desc: "Small, local, nothing fancy. Good for chai and snacks." }
        ]
      },
      {
        heading: "Why it works as a student day trip",
        paragraphs: [
          "Kasauli has a curfew for visitors after sunset — which means it's naturally a day trip destination. You're not staying overnight, which makes it easier to get parental approval, fits within most college hostel curfews, and keeps the whole thing simple to plan.",
          "It's a good first trip for groups where some people have never really travelled with friends before, or where parents are on the fence about letting them go."
        ]
      },
      {
        heading: "What to keep in mind",
        bullets: [
          "Carry cash — not everything in Kasauli accepts UPI or cards",
          "Wear comfortable shoes — the trails are easy but you'll be walking",
          "It can get cold even in September, especially at higher points — carry a light jacket",
          "Entry to certain parts of the cantonment area requires ID proof"
        ]
      },
      {
        heading: "The honest take",
        paragraphs: [
          "Kasauli isn't going to be the most thrilling trip you ever take. But it's calm, it's easy, it's beautiful in a quiet way, and it's the kind of place where you actually get to talk to your friends without the chaos of a bigger destination. Sometimes that's exactly what a college trip should be.",
          "If you're looking at doing this with a group — Ghumi Ghumi runs organised day outs to Kasauli from Chandigarh with transport, a trip leader, and the option to share trip details with parents through the Parent Portal."
        ]
      }
    ]
  },
  "spiti": {
    title: "Surviving Spiti Valley on a College Budget: Stargazing & High Passes",
    subtitle: "12 Days Across India's Middle Land • Authentic Student Expedition",
    location: "Spiti Valley, Himachal Pradesh",
    heroImg: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1400&q=80",
    heading: "Zero Network Bars, Infinite Stars: An Expedition Beyond Comfort",
    text1: "Most college trips end at an overcrowded hill station mall road. Spiti is entirely different—it is where you test your limits, disconnect from endless social media feeds, and discover what teamwork really feels like. Climbing up through Rohtang and Kunzum Pass at 15,000 feet, you enter a stark, high-altitude desert where centuries-old monasteries cling to impossibly sheer cliffs.",
    text2: "Staying in local homestays in Kaza and Langza, warming our hands over wood-fired bukhari heaters, and staring up at the Milky Way stretching across pitch-black skies changes your perspective. It taught our crew resilience, minimalism, and the power of true peer community. With Ghumi Ghumi expedition captains constantly monitoring trail conditions and emergency oxygen kits on hand, we had the confidence to push our boundaries safely.",
    stats: [
      { value: "12", label: "Days" },
      { value: "4000m+", label: "Avg Altitude" },
      { value: "6", label: "Monasteries" }
    ],
    sideImg: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=800&q=80"
  },
  "kerala": {
    title: "Floating Through Kerala: Why Every College Crew Needs a Backwaters Getaway",
    subtitle: "7 Days of Sunsets, Palm Canals & Coastal Feasts • Relaxed Group Travel",
    location: "Backwaters, Kerala",
    heroImg: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=1400&q=80",
    heading: "Trading Exam Books for Houseboat Decks and Coconut Groves",
    text1: "After wrapping up our final semester exams, our college gang wanted water, great food, and unhurried mornings. Flying south into Kochi, we traded textbook stress for slow-moving houseboats drifting through Alleppey’s maze of green canals and coconut palm lagoons.",
    text2: "Days were spent cycling through quiet coastal villages, cheering at local canoe boat races, and eating hot parottas and spicy curry on fresh banana leaves. Ghumi Ghumi’s student-first travel model meant our group bonded naturally with university travellers from across India. It was safe, affordable, and the exact celebratory send-off our graduation crew deserved.",
    stats: [
      { value: "7", label: "Days" },
      { value: "0m", label: "Sea Level" },
      { value: "100%", label: "Chill Factor" }
    ],
    sideImg: "https://images.unsplash.com/photo-1544551763-46a013bb70d5?auto=format&fit=crop&w=800&q=80"
  }
};

MOCK_BLOGS["spiti-alt"] = MOCK_BLOGS["spiti"];

export default function BlogDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const blog = MOCK_BLOGS[id] || MOCK_BLOGS["kasauli"];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  const description = blog.metaDescription || `${(blog.text1 || blog.intro?.[0] || blog.subtitle)?.slice(0, 160)}...`;

  const schemas = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      "headline": blog.headline || blog.title,
      "description": description,
      "image": blog.heroImg?.startsWith("http") ? blog.heroImg : `https://theghumighumi.in${blog.heroImg}`,
      "author": {
        "@type": "Organization",
        "name": "Ghumi Ghumi"
      },
      "publisher": {
        "@type": "Organization",
        "name": "Ghumi Ghumi",
        "logo": {
          "@type": "ImageObject",
          "url": "https://theghumighumi.in/logo.svg"
        }
      },
      "datePublished": blog.datePublished || "2026-09-07"
    }
  ];

  if (blog.faqs && blog.faqs.length > 0) {
    schemas.push({
      "@context": "https://schema.org",
      "@type": "FAQPage",
      "mainEntity": blog.faqs.map(faq => ({
        "@type": "Question",
        "name": faq.q,
        "acceptedAnswer": {
          "@type": "Answer",
          "text": faq.a
        }
      }))
    });
  }

  return (
    <div className="bg-background text-foreground min-h-screen">
      <SEO
        title={blog.title}
        description={description}
        canonical={`/blog/${id}`}
        image={blog.heroImg}
        type="article"
        schema={schemas}
      />

      {/* Article Header & Editorial Meta (Natural Flow) */}
      <header className="pt-8 sm:pt-14 pb-4 px-5 sm:px-8 max-w-5xl mx-auto text-left">
        <div className="flex flex-wrap items-center gap-2.5 mb-4 text-xs font-semibold uppercase tracking-wider">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-emerald-800 dark:text-emerald-300">
            <MapPin className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            {blog.location}
          </span>
          <span className="text-muted-foreground">•</span>
          <span className="text-muted-foreground font-medium">Ghumi Ghumi Student Travel</span>
        </div>

        <h1 className="font-display text-2xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 leading-[1.2] tracking-tight">
          {blog.headline || blog.title}
        </h1>

        {blog.subtitle && (
          <p className="text-base sm:text-lg text-muted-foreground font-medium leading-relaxed mb-4">
            {blog.subtitle}
          </p>
        )}

        <div className="flex items-center gap-3 text-xs text-muted-foreground pt-3 border-t border-border/50">
          <span>By Ghumi Ghumi Team</span>
          <span>•</span>
          <span>{blog.datePublished ? new Date(blog.datePublished).toLocaleDateString("en-IN", { month: "short", day: "numeric", year: "numeric" }) : "Student Travel"}</span>
          <span>•</span>
          <span>5 min read</span>
        </div>
      </header>

      {/* Featured Editorial Photo */}
      <div className="px-4 sm:px-8 max-w-5xl mx-auto mb-8 sm:mb-12">
        <div className="rounded-2xl sm:rounded-3xl overflow-hidden aspect-[16/10] sm:aspect-[21/9] max-h-[460px] w-full border border-border shadow-md bg-muted relative">
          <img
            src={blog.heroImg}
            alt={blog.title}
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      {/* Narrative Section */}
      <section className="py-12 md:py-20 px-5 sm:px-8 max-w-6xl mx-auto">
        {blog.sections ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <article className="lg:col-span-8 space-y-10">
              {/* Intro paragraphs */}
              {blog.intro && (
                <div className="space-y-4 text-base sm:text-lg text-foreground/90 leading-relaxed font-sans-inter">
                  {blog.intro.map((p, idx) => (
                    <p key={idx} className={idx === 0 ? "text-lg sm:text-xl font-medium text-foreground" : ""}>
                      {p}
                    </p>
                  ))}
                </div>
              )}

              {/* Dynamic sections */}
              {blog.sections.map((sec, idx) => (
                <div key={idx} className="space-y-4 pt-4 border-t border-border/60">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                    {sec.heading}
                  </h2>

                  {sec.subtext && (
                    <p className="text-xs sm:text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                      {sec.subtext}
                    </p>
                  )}

                  {sec.content && (
                    <p className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                      {sec.content}
                    </p>
                  )}

                  {sec.intro && (
                    <p className="text-sm sm:text-base text-foreground font-medium">
                      {sec.intro}
                    </p>
                  )}

                  {sec.items && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                      {sec.items.map((item, i) => (
                        <div key={i} className="p-4 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
                          <h3 className="font-bold text-sm sm:text-base text-foreground">
                            {item.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                            {item.desc}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.paragraphs && (
                    <div className="space-y-3">
                      {sec.paragraphs.map((para, pIdx) => (
                        <p key={pIdx} className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                          {para}
                        </p>
                      ))}
                    </div>
                  )}

                  {sec.bullets && (
                    <ul className="space-y-2.5 pt-1">
                      {sec.bullets.map((bullet, bIdx) => (
                        <li key={bIdx} className="flex items-start gap-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed">
                          <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                          <span>{bullet}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  {sec.subsections && (
                    <div className="space-y-6 pt-2">
                      {sec.subsections.map((sub, sIdx) => (
                        <div key={sIdx} className="space-y-3">
                          <h3 className="font-display text-lg sm:text-xl font-bold text-foreground">
                            {sub.subheading}
                          </h3>
                          {sub.bullets && (
                            <ul className="space-y-2.5 pt-1">
                              {sub.bullets.map((b, bIdx) => (
                                <li key={bIdx} className="flex items-start gap-2.5 text-sm sm:text-base text-muted-foreground leading-relaxed">
                                  <CheckCircle2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                                  <span>{b}</span>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {sec.afterParagraphs && (
                    <div className="space-y-3 pt-2">
                      {sec.afterParagraphs.map((para, apIdx) => (
                        <p key={apIdx} className="text-sm sm:text-base text-muted-foreground leading-relaxed">
                          {para}
                        </p>
                      ))}
                    </div>
                  )}

                  {sec.linkCta && (
                    <div className="pt-2">
                      <Link
                        to={sec.linkCta.url}
                        className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-emerald-800 dark:text-emerald-300 hover:underline"
                      >
                        <span>{sec.linkCta.text}</span>
                      </Link>
                    </div>
                  )}

                  {sec.multiLinks && (
                    <div className="pt-2 space-y-2">
                      {sec.multiLinks.map((ml, mlIdx) => (
                        <div key={mlIdx}>
                          <Link
                            to={ml.url}
                            className="inline-flex items-center gap-1.5 text-sm sm:text-base font-semibold text-emerald-800 dark:text-emerald-300 hover:underline"
                          >
                            <span>{ml.text}</span>
                          </Link>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}

              {/* FAQs Section */}
              {blog.faqs && blog.faqs.length > 0 && (
                <div className="space-y-6 pt-6 border-t border-border/60">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                    Frequently asked questions
                  </h2>
                  <div className="space-y-4">
                    {blog.faqs.map((faq, fIdx) => (
                      <div key={fIdx} className="p-5 rounded-2xl bg-card border border-border space-y-2 shadow-2xs">
                        <h3 className="font-bold text-sm sm:text-base text-foreground">
                          {faq.q}
                        </h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                          {faq.a}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Dedicated Trip CTA Banner if available */}
              {blog.tripSlug && (
                <div className="rounded-3xl bg-[hsl(150_25%_18%)] text-white p-6 sm:p-8 space-y-4 shadow-xl border border-emerald-500/20">
                  <span className="text-xs uppercase tracking-widest text-[#C8A977] font-semibold">Organised Student Day Out</span>
                  <h3 className="font-display text-2xl sm:text-3xl font-bold leading-snug">
                    Experience Kasauli With Ghumi Ghumi
                  </h3>
                  <p className="text-xs sm:text-sm text-white/80 max-w-xl leading-relaxed">
                    Round-trip transport from Chandigarh, verified trip leader, Gilbert Trail nature walk, and transparent details accessible to parents via the Parent Portal.
                  </p>
                  <div className="pt-2">
                    <Link
                      to={`/trips/${blog.tripSlug}`}
                      className="inline-flex items-center gap-2 rounded-full bg-[#C8A977] hover:bg-[#b59868] text-black font-bold px-6 py-3 text-sm shadow-md transition-all hover:scale-[1.02]"
                    >
                      <span>{blog.tripCta}</span>
                      <ChevronRight className="h-4 w-4" />
                    </Link>
                  </div>
                </div>
              )}
            </article>

            {/* Sidebar with Stats & Image */}
            <aside className="lg:col-span-4 space-y-6">
              {blog.stats && (
                <div className="p-6 rounded-3xl bg-card border border-border space-y-5 shadow-xs">
                  <h3 className="font-display text-lg font-bold text-foreground">Trip At A Glance</h3>
                  <div className="space-y-4">
                    {blog.stats.map((s, idx) => (
                      <div key={idx} className="flex items-center justify-between pb-3 border-b border-border/50 last:border-b-0">
                        <span className="text-xs text-muted-foreground uppercase font-semibold tracking-wider">{s.label}</span>
                        <span className="text-lg font-mono font-bold text-foreground">{s.value}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Side Portrait Photo */}
              <div className="relative h-[380px] rounded-3xl overflow-hidden border border-border shadow-md">
                <img
                  src={blog.sideImg}
                  alt={blog.title}
                  className="w-full h-full object-cover"
                />
              </div>
            </aside>
          </div>
        ) : (
          /* LEGACY TWO-COLUMN BLOG LAYOUT FOR SPITI & KERALA */
          <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
            <div className="md:col-span-6 md:col-start-1">
              <h2 className="font-display text-2xl sm:text-3xl text-foreground font-semibold mb-6">
                {blog.heading}
              </h2>
              <p className="text-base text-muted-foreground mb-6 leading-relaxed">
                {blog.text1}
              </p>
              <p className="text-sm text-muted-foreground/90 mb-8 leading-relaxed">
                {blog.text2}
              </p>

              <div className="flex gap-8 border-l-2 border-[hsl(150_25%_18%)] pl-6 py-2">
                {blog.stats.map((s, idx) => (
                  <div key={idx} className="flex flex-col">
                    <span className="text-2xl font-display font-bold text-foreground">{s.value}</span>
                    <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-1">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-5 md:col-start-8 mt-6 md:mt-0 relative h-[420px] sm:h-[500px] rounded-3xl overflow-hidden border border-border">
              <img
                src={blog.sideImg}
                alt={blog.title}
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        )}
      </section>

      {/* Back button container */}
      <div className="pb-16 text-center">
        <button
          onClick={() => nav("/")}
          className="rounded-full bg-[hsl(150_25%_18%)] hover:bg-[hsl(150_25%_25%)] text-white px-8 py-3 text-sm font-semibold transition-colors shadow-sm inline-flex items-center gap-2"
        >
          Back to Home
        </button>
      </div>
    </div>
  );
}
