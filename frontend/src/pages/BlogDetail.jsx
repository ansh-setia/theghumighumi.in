import { useParams, useNavigate, Link } from "react-router-dom";
import { useEffect } from "react";
import { MapPin, ArrowRight, CheckCircle2, ChevronRight } from "lucide-react";
import SEO from "@/components/SEO";

const MOCK_BLOGS = {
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
    tripSlug: "kasauli-day-out-16aug",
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

  return (
    <div className="bg-background text-foreground min-h-screen">
      <SEO
        title={blog.title}
        description={description}
        canonical={`/blog/${id}`}
        image={blog.heroImg}
        type="article"
        schema={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "headline": blog.title,
          "description": description,
          "image": blog.heroImg,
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
          }
        }}
      />

      {/* Hero Section */}
      <section className="relative h-[65vh] sm:h-[75vh] w-full overflow-hidden rounded-b-[28px] sm:rounded-b-[36px]">
        <img
          src={blog.heroImg}
          alt={blog.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(150_25%_10%)]/95 via-[hsl(150_25%_10%)]/40 to-transparent"></div>

        {/* Banner Details */}
        <div className="absolute bottom-0 left-0 w-full p-6 sm:p-12 md:p-16 max-w-6xl mx-auto right-0">
          <div className="max-w-3xl text-white">
            <div className="flex items-center gap-2 mb-3 text-primary-foreground/85 text-xs font-semibold uppercase tracking-wider">
              <MapPin className="h-4 w-4 text-[#C8A977]" />
              <span>{blog.location}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-4 leading-tight">
              {blog.title}
            </h1>
            <p className="text-sm sm:text-base text-white/90 max-w-2xl font-medium tracking-wide leading-relaxed">
              {blog.subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Narrative Section */}
      <section className="py-12 md:py-20 px-5 sm:px-8 max-w-6xl mx-auto">
        {blog.sections ? (
          /* RICH STRUCTURED BLOG FOR KASAULI */
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <article className="lg:col-span-8 space-y-10">
              {/* Intro paragraphs */}
              <div className="space-y-4 text-base sm:text-lg text-foreground/90 leading-relaxed font-sans-inter">
                {blog.intro.map((p, idx) => (
                  <p key={idx} className={idx === 0 ? "text-lg sm:text-xl font-medium text-foreground" : ""}>
                    {p}
                  </p>
                ))}
              </div>

              {/* Dynamic sections */}
              {blog.sections.map((sec, idx) => (
                <div key={idx} className="space-y-4 pt-4 border-t border-border/60">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
                    {sec.heading}
                  </h2>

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
                </div>
              ))}

              {/* Dedicated Trip CTA Banner */}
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
              {/* Quick Trip Stats Card */}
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
