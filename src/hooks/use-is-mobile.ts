import { useMediaQuery } from "@/hooks/use-media-query";

// keep in sync with tailwind's `md` breakpoint
export const useIsMobile = () => useMediaQuery("(max-width: 767px)");
