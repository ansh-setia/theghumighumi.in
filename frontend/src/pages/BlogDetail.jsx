import { useParams, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { MapPin } from "lucide-react";
import SEO from "@/components/SEO";

const MOCK_BLOGS = {
  "kasauli": {
    title: "Colonial History & Pine Trails of Kasauli",
    subtitle: "3 Days of History & Immersion • Easy to Moderate • Small Group",
    location: "Kasauli, Himachal Pradesh",
    heroImg: "https://images.unsplash.com/photo-1470071459604-3b5ec3a7fe05?auto=format&fit=crop&w=1400&q=80",
    heading: "Echoes of Colonial History Amidst Pine Valleys",
    text1: "Nestled in the tranquil Shivalik hills, Kasauli is a historic hill station founded in 1842 as a British cantonment. Cobblestone paths, timbered gables, and Gothic-style architecture like Christ Church tell stories of a bygone era preserved amidst whispering pine and oak forests.",
    text2: "Walk along the scenic Gilbert Nature Trail, take in panoramic vistas from Manki Point, and explore century-old heritage estates. This immersive journey offers students a captivating fusion of colonial history, lush mountain landscapes, and peaceful solitude.",
    stats: [
      { value: "3", label: "Days" },
      { value: "1927m", label: "Altitude" },
      { value: "1842", label: "Established" }
    ],
    sideImg: "https://images.unsplash.com/photo-1578592391689-0e3d1a1b52b9?auto=format&fit=crop&w=800&q=80"
  },
  "spiti": {
    title: "The High Altitudes of Spiti",
    subtitle: "12 Days of Immersion • Moderate to Strenuous • Small Group",
    location: "Spiti Valley, Himachal Pradesh",
    heroImg: "https://images.unsplash.com/photo-1626621341517-bbf3d9990a23?auto=format&fit=crop&w=1400&q=80",
    heading: "A Journey Through Space and Spirit",
    text1: "Beyond the lush green foothills of the Himalayas lies a world stripped bare. Spiti—meaning 'The Middle Land'—is a high-altitude desert that bridges the gap between India and Tibet. It is a landscape of stark, unyielding beauty, where centuries-old monasteries cling to impossible cliffs and the wind carries the hum of ancient mantras.",
    text2: "This is not merely a tour; it is an expedition into stillness. We navigate rugged terrains, cross high mountain passes, and immerse ourselves in the quiet resilience of local communities. It’s a physical challenge paired with deep introspection, designed for those who seek the raw edge of the world.",
    stats: [
      { value: "12", label: "Days" },
      { value: "4000m+", label: "Avg Altitude" },
      { value: "6", label: "Monasteries" }
    ],
    sideImg: "https://lh3.googleusercontent.com/aida-public/AB6AXuBkapN0iy1qXuOORDE6jFQ3ECY7SXOEFap-3v89TGIXY5ZI4IMaLavxa4t4HjrzER9nY4wRmRTMhB9fhAfhK9IsV_jk3dGRcvNmLxDDj_9TwJsJVE27GLY0NdxRPlwcB8t700OBdH1pFG67QBbTDDJgKnQhBRZNzq0zjvZ_G4LYXyBftNRlQW-3oNbjLCNqkKmKCse-n1x6Xwg7Pmvp25qTSo9Z6alUG65eleLuCLkBq67ziN_ZrSEOY6dyeEXYiGdvv8CHt6H2EA"
  },
  "kerala": {
    title: "Backwaters & Biodiversity",
    subtitle: "7 Days of Immersion • Relaxed • Medium Group",
    location: "Backwaters, Kerala",
    heroImg: "https://lh3.googleusercontent.com/aida-public/AB6AXuDBn6cViEQMDiQBWbczbIyqUA3pFIFsQO-tMSR0f0uPDKka0QqTqKEx2T5hoxApFAQaGx7xlpPi62KAzjF4UQVmpg1AM249WO8YTMNfJLLpU-IWfvkyoQaVLpYlqrNt3cDVEFlMCDpyDvds1e4JgMJw4GB1C7jRHDtccwgMhUJEdSaNigt_KZ-l5FWHAIjV4GiRBqdhuS9AaWL6Sf57pABCNNSPKGLbcjNSBUJ7v6_BABTUVshO1iPbcCan8vhBr0NOwYwPcpvvZw",
    heading: "Drifting in Tranquil Waters",
    text1: "Venture into the heart of Kerala's famous backwaters—a labyrinthine network of interconnected canals, rivers, and lakes. Lined with leaning palms and dotted with rural villages, the waterways offer a peaceful window into a lifestyle that has remained unchanged for generations.",
    text2: "Climb aboard a traditional thatched houseboat, observe local fishing techniques, and discover the rich ecosystems home to hundreds of endemic bird species. It's a journey designed to restore rhythm to busy minds and inspire a love for nature's quiet details.",
    stats: [
      { value: "7", label: "Days" },
      { value: "0m", label: "Sea Level" },
      { value: "12", label: "Canal Hubs" }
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
