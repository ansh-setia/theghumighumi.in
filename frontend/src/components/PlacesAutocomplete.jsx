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
  const inputRef = useRef(null);
  const autocompleteRef = useRef(null);
  const [internalVal, setInternalVal] = useState(value || "");

  useEffect(() => {
    setInternalVal(value || "");
  }, [value]);

  useEffect(() => {
    if (!inputRef.current || !window.google?.maps?.places) return;

    try {
      const autocomplete = new window.google.maps.places.Autocomplete(inputRef.current, {
        componentRestrictions: { country: "in" },
        fields: ["place_id", "name", "formatted_address", "geometry"],
        types: ["geocode", "establishment"],
      });

      autocompleteRef.current = autocomplete;

      autocomplete.addListener("place_changed", () => {
        const place = autocomplete.getPlace();
        if (!place || !place.geometry || !place.geometry.location) return;

        const name = place.name || inputRef.current.value;
        const formattedAddress = place.formatted_address || name;
        const placeId = place.place_id || "";
        const latitude = place.geometry.location.lat();
        const longitude = place.geometry.location.lng();

        setInternalVal(name);
        if (onChange) onChange(name);

        if (onPlaceSelect) {
          onPlaceSelect({
            name,
            placeId,
            formattedAddress,
            latitude,
            longitude,
          });
        }
      });
    } catch (e) {
      console.warn("PlacesAutocomplete initialization note:", e);
    }
  }, [onPlaceSelect, onChange]);

  const handleChange = (e) => {
    const val = e.target.value;
    setInternalVal(val);
    if (onChange) onChange(val);
  };

  return (
    <div className={`relative flex items-center w-full ${className}`}>
      <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
      <Input
        ref={inputRef}
        type="text"
        value={internalVal}
        onChange={handleChange}
        placeholder={placeholder}
        className="pl-10 pr-4 bg-background"
        data-testid={dataTestId}
      />
    </div>
  );
}
