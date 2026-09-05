import { useParams, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { MapPin } from "lucide-react";
import SEO from "@/components/SEO";

const MOCK_BLOGS = {
  "kasauli": {
    title: "Why Kasauli is the Ultimate Weekend Reset from College Burnout",
    subtitle: "A Student's Guide to Pine Trails, Maggi Stops & Headspace • 3 Days",
    location: "Kasauli, Himachal Pradesh",
    heroImg: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80",
    heading: "Ditching Semester Stress for Pine Forests and Ridge Sunsets",
    text1: "Between back-to-back 8:30 AM lectures, assignment deadlines, and hostel food fatigue, there comes a point in the semester where your brain simply begs for an exit. That’s how five of us ended up booking the Ghumi Ghumi weekend escape to Kasauli. Just four hours from Chandigarh and Delhi, the moment the bus hit the pine-covered bends of the Shivalik hills, the campus noise completely melted away.",
    text2: "We spent mornings hiking the dirt tracks of Gilbert Nature Trail—watching the morning mist roll over deep green valleys—and evenings huddled around roadside stalls sipping steaming adrak chai and sharing honest life stories. With vetted group stays, certified trek captains handling every detail, and our parents relaxed thanks to live updates on the Parent Portal, we had zero anxiety. If you need a pocket-friendly weekend to recharge your mental battery with good humans, Kasauli is it.",
    stats: [
      { value: "3", label: "Days" },
      { value: "1927m", label: "Altitude" },
      { value: "₹1,899", label: "Budget Friendly" }
    ],
    sideImg: "https://images.unsplash.com/photo-1578592391689-0e3d1a1b52b9?auto=format&fit=crop&w=800&q=80"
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
// Add alias for third card
MOCK_BLOGS["spiti-alt"] = MOCK_BLOGS["spiti"];

export default function BlogDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const blog = MOCK_BLOGS[id] || MOCK_BLOGS["kasauli"];

  // Scroll to top on page load
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [id]);

  return (
    <div className="bg-background text-foreground min-h-screen">
      <SEO
        title={blog.title}
        description={`${blog.text1?.slice(0, 160)}...`}
        canonical={`/blog/${id}`}
        image={blog.heroImg}
        type="article"
        schema={{
          "@context": "https://schema.org",
          "@type": "BlogPosting",
          "headline": blog.title,
          "description": blog.text1,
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
      <section className="relative h-[70vh] sm:h-[80vh] w-full overflow-hidden rounded-b-3xl">
        <img
          src={blog.heroImg}
          alt={blog.title}
          className="absolute inset-0 w-full h-full object-cover"
        />
        {/* Dark overlay matching primary theme */}
        <div className="absolute inset-0 bg-gradient-to-t from-[hsl(150_25%_10%)]/95 via-[hsl(150_25%_10%)]/30 to-transparent"></div>
        
        {/* Banner Details */}
        <div className="absolute bottom-0 left-0 w-full p-6 sm:p-12 md:p-16 max-w-6xl mx-auto right-0">
          <div className="max-w-2xl text-white">
            <div className="flex items-center gap-2 mb-4 text-primary-foreground/80 text-xs font-semibold uppercase tracking-wider">
              <MapPin className="h-4 w-4" />
              <span>{blog.location}</span>
            </div>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold mb-4 leading-tight">
              {blog.title}
            </h1>
            <p className="text-sm sm:text-base opacity-90 max-w-xl font-medium tracking-wide">
              {blog.subtitle}
            </p>
          </div>
        </div>
      </section>

      {/* Narrative Section */}
      <section className="py-16 md:py-24 px-6 max-w-6xl mx-auto">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-center">
          
          {/* Narrative text Column */}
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
            
            {/* Stats row */}
            <div className="flex gap-8 border-l-2 border-[hsl(150_25%_18%)] pl-6 py-2">
              {blog.stats.map((s, idx) => (
                <div key={idx} className="flex flex-col">
                  <span className="text-2xl font-display font-bold text-foreground">{s.value}</span>
                  <span className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider mt-1">{s.label}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Portrait Side Image Column */}
          <div className="md:col-span-5 md:col-start-8 mt-6 md:mt-0 relative h-[420px] sm:h-[500px] rounded-3xl overflow-hidden border border-border">
            <img
              src={blog.sideImg}
              alt="Immersive landscape check check"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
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
