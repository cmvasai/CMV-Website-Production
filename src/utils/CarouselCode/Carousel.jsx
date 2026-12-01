import { useEffect, useState, useRef, useCallback } from "react";
import { motion, useMotionValue, animate } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { scrollToTop } from "../scrollUtils";

/**
 * Spotlight + peek carousel for homepage "Our Events".
 * Content-driven height, swipe/drag, dots, keyboard, autoplay.
 */
export default function Carousel({ items = [], autoplay = true, autoplayDelay = 4000 }) {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [slideWidth, setSlideWidth] = useState(0);
  const navigate = useNavigate();
  const trackRef = useRef(null);
  const viewportRef = useRef(null);
  const x = useMotionValue(0);

  const count = items.length;
  // Peek: active slide ~84% of viewport, neighbors show on sides
  const PEAK_RATIO = 0.84;
  const GAP = 12;

  const measure = useCallback(() => {
    if (!viewportRef.current) return;
    const vw = viewportRef.current.offsetWidth;
    const width = Math.max(200, vw * PEAK_RATIO);
    setSlideWidth(width);
  }, []);

  useEffect(() => {
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [measure]);

  const offsetForIndex = useCallback(
    (index) => {
      if (!viewportRef.current || !slideWidth) return 0;
      const vw = viewportRef.current.offsetWidth;
      const centerOffset = (vw - slideWidth) / 2;
      return -(index * (slideWidth + GAP)) + centerOffset;
    },
    [slideWidth]
  );

  // Snap track to current index
  useEffect(() => {
    if (!slideWidth || isDragging) return;
    const controls = animate(x, offsetForIndex(currentIndex), {
      type: "spring",
      stiffness: 280,
      damping: 32,
      mass: 0.8,
    });
    return controls.stop;
  }, [currentIndex, slideWidth, isDragging, offsetForIndex, x]);

  // Autoplay
  useEffect(() => {
    if (!autoplay || isDragging || isHovered || count < 2) return;
    const id = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % count);
    }, autoplayDelay);
    return () => clearInterval(id);
  }, [autoplay, autoplayDelay, isDragging, isHovered, count]);

  const goTo = useCallback(
    (index) => {
      if (count === 0) return;
      const next = ((index % count) + count) % count;
      setCurrentIndex(next);
    },
    [count]
  );

  const handleDragEnd = useCallback(
    (_, info) => {
      setIsDragging(false);
      const threshold = Math.min(60, slideWidth * 0.15);
      const velocity = info.velocity.x;
      let next = currentIndex;

      if (info.offset.x < -threshold || velocity < -400) {
        next = Math.min(currentIndex + 1, count - 1);
      } else if (info.offset.x > threshold || velocity > 400) {
        next = Math.max(currentIndex - 1, 0);
      }

      // Loop at edges when flicking past ends
      if (currentIndex === count - 1 && (info.offset.x < -threshold || velocity < -400)) {
        next = 0;
      } else if (currentIndex === 0 && (info.offset.x > threshold || velocity > 400)) {
        next = count - 1;
      }

      setCurrentIndex(next);
    },
    [currentIndex, count, slideWidth]
  );

  const handleSlideClick = useCallback(
    (index) => {
      if (isDragging) return;
      if (index === currentIndex) {
        navigate("/events");
        setTimeout(() => scrollToTop(), 100);
      } else {
        goTo(index);
      }
    },
    [isDragging, currentIndex, navigate, goTo]
  );

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goTo(currentIndex - 1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goTo(currentIndex + 1);
      } else if (e.key === "Enter") {
        e.preventDefault();
        navigate("/events");
        setTimeout(() => scrollToTop(), 100);
      }
    },
    [currentIndex, goTo, navigate]
  );

  if (!items || count === 0) {
    return (
      <div className="w-full bg-white dark:bg-gray-900 py-10 text-center text-gray-500 dark:text-gray-400">
        No events to display
      </div>
    );
  }

  return (
    <section
      className="relative w-full bg-white dark:bg-gray-900"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      aria-roledescription="carousel"
      aria-label="Our Events"
    >
      <div
        ref={viewportRef}
        className="relative w-full overflow-hidden px-0 sm:px-1"
        tabIndex={0}
        onKeyDown={handleKeyDown}
        role="group"
        aria-label={`Slide ${currentIndex + 1} of ${count}`}
      >
        <motion.div
          ref={trackRef}
          className="flex items-stretch touch-pan-y py-2 sm:py-3"
          style={{ x, gap: GAP }}
          drag={count > 1 ? "x" : false}
          dragConstraints={{ left: -10000, right: 10000 }}
          dragElastic={0.12}
          dragMomentum={false}
          onDragStart={() => setIsDragging(true)}
          onDragEnd={handleDragEnd}
        >
          {items.map((item, index) => {
            const isActive = index === currentIndex;
            return (
              <motion.article
                key={item._id || index}
                className="relative flex-shrink-0 cursor-pointer select-none"
                style={{ width: slideWidth || "84%" }}
                onClick={() => handleSlideClick(index)}
                animate={{
                  scale: isActive ? 1 : 0.94,
                  opacity: isActive ? 1 : 0.72,
                }}
                transition={{ type: "spring", stiffness: 300, damping: 30 }}
                aria-hidden={!isActive}
              >
                <div
                  className={`h-full overflow-hidden rounded-xl sm:rounded-2xl border bg-white dark:bg-gray-900 transition-shadow duration-300 ${
                    isActive
                      ? "border-orange-200/80 dark:border-orange-500/30 shadow-xl dark:shadow-[0_20px_40px_-12px_rgba(0,0,0,0.45)]"
                      : "border-gray-100 dark:border-gray-700 shadow-md"
                  }`}
                >
                  {/* Image — aspect drives height */}
                  <div className="relative aspect-[4/5] sm:aspect-[16/10] lg:aspect-[16/9] overflow-hidden">
                    <img
                      src={item.image}
                      alt={item.title || "Event"}
                      className="h-full w-full object-cover"
                      draggable={false}
                      loading={index === 0 ? "eager" : "lazy"}
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />

                    {isActive && (
                      <span className="absolute top-3 right-3 rounded-full bg-gradient-to-r from-orange-500 to-orange-400 px-2.5 py-1 text-[10px] sm:text-xs font-semibold text-white shadow-md tracking-wide">
                        FEATURED
                      </span>
                    )}

                    {/* Title overlay on image for compact mobile read */}
                    <div className="absolute bottom-0 left-0 right-0 p-3 sm:p-4 md:p-5">
                      <h3
                        className={`font-bold text-white drop-shadow-sm line-clamp-2 ${
                          isActive
                            ? "text-base sm:text-xl md:text-2xl"
                            : "text-sm sm:text-lg"
                        }`}
                      >
                        {item.title}
                      </h3>
                      {isActive && item.description && (
                        <p className="mt-1 text-xs sm:text-sm md:text-base text-white/90 line-clamp-2 leading-snug">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </motion.article>
            );
          })}
        </motion.div>
      </div>

      {/* Dots */}
      {count > 1 && (
        <div
          className="flex justify-center items-center gap-2 pb-1 pt-1"
          role="tablist"
          aria-label="Carousel pagination"
        >
          {items.map((_, index) => (
            <button
              key={index}
              type="button"
              role="tab"
              aria-selected={index === currentIndex}
              aria-label={`Go to slide ${index + 1}`}
              className={`transition-all duration-300 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-orange-400 ${
                index === currentIndex
                  ? "w-7 sm:w-8 h-2.5 bg-gradient-to-r from-orange-500 to-orange-400"
                  : "w-2.5 h-2.5 bg-gray-300 dark:bg-gray-600 hover:bg-gray-400 dark:hover:bg-gray-500"
              }`}
              onClick={() => goTo(index)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
