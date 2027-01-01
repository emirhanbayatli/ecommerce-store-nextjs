"use client";
import { useState, useEffect } from "react";
import Image from "next/image";

type CarouselProps = {
  images: string[];
  className?: string;
};

export default function Carousel({ images, className = "" }: CarouselProps) {
  const safeImages =
    Array.isArray(images) && images.length > 0 ? images : ["/error-image.png"];
  const [currentIndex, setCurrentIndex] = useState(0);
  const activeIndex = currentIndex < safeImages.length ? currentIndex : 0;

  useEffect(() => {
    if (safeImages.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) =>
        prev >= safeImages.length - 1 ? 0 : prev + 1,
      );
    }, 5000);

    return () => clearInterval(interval);
  }, [safeImages.length]);

  function nextImage() {
    setCurrentIndex((prev) => (prev >= safeImages.length - 1 ? 0 : prev + 1));
  }

  function prevImage() {
    setCurrentIndex((prev) => (prev <= 0 ? safeImages.length - 1 : prev - 1));
  }

  return (
    <div
      data-testid="carousel"
      className={`relative flex flex-col items-center justify-center max-w-4xl mx-auto overflow-hidden rounded-xl bg-gray-50 dark:bg-zinc-800/40 ${className}`}
    >
      <div className="relative w-full aspect-square sm:aspect-[4/3]">
        <Image
          data-testid={`carousel-images-${activeIndex}`}
          src={safeImages[activeIndex]}
          alt={`Image ${activeIndex + 1}`}
          fill
          className="object-contain p-4"
          sizes="(max-width: 640px) 100vw, (max-width: 768px) 80vw, (max-width: 1024px) 60vw, 50vw"
        />
      </div>

      {safeImages.length > 1 && (
        <>
          <button
            type="button"
            data-testid="carousel-prev-button"
            onClick={prevImage}
            aria-label="Previous Image"
            className="absolute top-1/2 left-3 -translate-y-1/2 bg-white/90 dark:bg-zinc-900/90 text-gray-900 dark:text-zinc-100 border border-gray-200 dark:border-zinc-700 rounded-full w-9 h-9 flex items-center justify-center shadow hover:scale-105 transition-transform cursor-pointer"
          >
            ‹
          </button>
          <button
            type="button"
            data-testid="carousel-next-button"
            onClick={nextImage}
            aria-label="Next Image"
            className="absolute top-1/2 right-3 -translate-y-1/2 bg-white/90 dark:bg-zinc-900/90 text-gray-900 dark:text-zinc-100 border border-gray-200 dark:border-zinc-700 rounded-full w-9 h-9 flex items-center justify-center shadow hover:scale-105 transition-transform cursor-pointer"
          >
            ›
          </button>
          <div className="flex items-center justify-center gap-1.5 pb-3">
            {safeImages.map((_, idx) => (
              <button
                key={idx}
                type="button"
                aria-label={`View image ${idx + 1}`}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === activeIndex
                    ? "w-6 bg-indigo-600 dark:bg-indigo-400"
                    : "w-2 bg-gray-300 dark:bg-zinc-600"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </div>
  );
}
