import { useEffect, useRef, useState } from "react";
import { Input } from "@/components/ui/input";
import { MapPin, Search } from "lucide-react";

export default function PlacesAutocomplete({
  value = "",
  onChange,
  onPlaceSelect,
  placeholder = "Search destination in India (e.g. Kasol, Spiti...)",
  className = "",
  dataTestId = "places-autocomplete-input",
}) {
  const [internalVal, setInternalVal] = useState(value || "");
  const [predictions, setPredictions] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    setInternalVal(value || "");
  }, [value]);

  // Hide custom dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const fetchPredictions = (input) => {
    if (!input || input.trim().length < 2) {
      setPredictions([]);
      setIsOpen(false);
      return;
    }

    if (!window.google?.maps?.places?.AutocompleteService) {
      return;
    }

    try {
      setLoading(true);
      const service = new window.google.maps.places.AutocompleteService();
      service.getPlacePredictions(
        {
          input: input,
          componentRestrictions: { country: "in" },
          types: ["geocode", "establishment"],
        },
        (results, status) => {
          setLoading(false);
          if (status === window.google.maps.places.PlacesServiceStatus.OK && results) {
            setPredictions(results);
            setIsOpen(true);
          } else {
            setPredictions([]);
            setIsOpen(false);
          }
        }
      );
    } catch (err) {
      setLoading(false);
      console.warn("AutocompleteService error:", err);
    }
  };

  const handleInputChange = (e) => {
    const val = e.target.value;
    setInternalVal(val);
    if (onChange) onChange(val);
    fetchPredictions(val);
  };

  const handleSelectPrediction = (prediction) => {
    const name = prediction.structured_formatting?.main_text || prediction.description;
    const formattedAddress = prediction.description;
    const placeId = prediction.place_id;

    setInternalVal(name);
    setIsOpen(false);
    if (onChange) onChange(name);

    // Geocode to get latitude and longitude
    if (window.google?.maps?.Geocoder) {
      const geocoder = new window.google.maps.Geocoder();
      geocoder.geocode({ placeId: placeId }, (results, status) => {
        if (status === "OK" && results[0] && results[0].geometry) {
          const lat = results[0].geometry.location.lat();
          const lng = results[0].geometry.location.lng();

          if (onPlaceSelect) {
            onPlaceSelect({
              name,
              placeId,
              formattedAddress,
              latitude: lat,
              longitude: lng,
            });
          }
        } else {
          if (onPlaceSelect) {
            onPlaceSelect({
              name,
              placeId,
              formattedAddress,
              latitude: 0,
              longitude: 0,
            });
          }
        }
      });
    } else if (onPlaceSelect) {
      onPlaceSelect({
        name,
        placeId,
        formattedAddress,
        latitude: 0,
        longitude: 0,
      });
    }
  };

  return (
    <div ref={containerRef} className={`relative flex flex-col w-full ${className}`}>
      <div className="relative flex items-center w-full">
        <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          type="text"
          value={internalVal}
          onChange={handleInputChange}
          onFocus={() => {
            if (predictions.length > 0) setIsOpen(true);
          }}
          placeholder={placeholder}
          className="pl-10 pr-4 bg-background"
          data-testid={dataTestId}
        />
      </div>

      {/* CUSTOM REACT DROPDOWN (INSIDE DOM TREE, 100% CLICKABLE) */}
      {isOpen && predictions.length > 0 && (
        <div className="absolute top-full left-0 right-0 z-[999999] mt-1 max-h-60 overflow-y-auto rounded-md border border-border bg-card shadow-lg">
          {predictions.map((p) => (
            <div
              key={p.place_id}
              onClick={() => handleSelectPrediction(p)}
              className="flex items-start gap-2.5 px-3 py-2.5 text-xs hover:bg-muted cursor-pointer transition-colors border-b border-border/40 last:border-0 text-foreground"
            >
              <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <div className="font-semibold text-foreground truncate">
                  {p.structured_formatting?.main_text || p.description}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {p.structured_formatting?.secondary_text || p.description}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
