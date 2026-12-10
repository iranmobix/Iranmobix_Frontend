"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import AutoScroll from "embla-carousel-auto-scroll";
import { observeTeamAutoScroll } from "../utils/team-auto-scroll";
import { UserRound } from "lucide-react";
import useEmblaCarousel from "embla-carousel-react";
import { useAboutTeam } from "../hooks/use-about-team";
import { SectionDataState } from "@/shared/components/section-data-state";

export function AboutTeamSection() {
  const { data, isPending, isError, refetch } = useAboutTeam();
  const [repeat, setRepeat] = useState(false);
  const [autoScroll] = useState(() => AutoScroll({
    direction: "forward", speed: 0.65, startDelay: 600, playOnInit: false,
    stopOnInteraction: true, stopOnMouseEnter: false, stopOnFocusIn: false,
  }));
  const [viewportRef, carousel] = useEmblaCarousel({
    direction: "rtl", align: "center", containScroll: "trimSnaps", dragFree: true, loop: true,
  }, [autoScroll]);
  const members = data ?? [];
  const slides = repeat ? [...members, ...members] : members;
  useEffect(() => {
    if (!carousel) return;
    return observeTeamAutoScroll(carousel, members.length, setRepeat);
  }, [carousel, members.length]);

  return <section aria-labelledby="about-team-title" className="-mx-4 mt-10 overflow-hidden bg-neutral-100 pt-8 pb-14 sm:-mx-6 lg:-mx-10 lg:mt-16 lg:pt-12 lg:pb-16">
    <div className="mx-auto max-w-[1284px] px-4 sm:px-6 lg:px-10">
      <h2 id="about-team-title" className="text-mobile-h6 text-neutral-900 lg:text-desktop-h2">تیم ایران موبیکس</h2>
      <p className="mt-3 text-mobile-body-m text-neutral-900 lg:mt-4">
        بعضی از ما را به چهره می‌شناسید، بعضی را به صدا و بعضی را از نتیجه کارمان. ما در کنار هم ایران موبیکس را می‌سازیم.
      </p>
    </div>
    <div className="mt-6 lg:mt-10">
      {members.length ? <div ref={viewportRef} dir="rtl" role="region" aria-label="اعضای تیم ایران موبیکس"
        aria-roledescription="اسلایدر" tabIndex={0}
        onKeyDown={event => {
          if (event.key === "ArrowLeft") { event.preventDefault(); carousel?.scrollNext(); }
          if (event.key === "ArrowRight") { event.preventDefault(); carousel?.scrollPrev(); }
        }}
        className="cursor-grab overflow-hidden outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-300 active:cursor-grabbing">
        <ul className="flex touch-pan-y gap-4 select-none">
          {slides.map((member, index) => <li aria-hidden={index >= members.length ? true : undefined} key={member.full_name + "-" + index} className="min-w-0 flex-[0_0_200px] lg:basis-[calc((100%_-_96px)/6)]">
            <article data-team-card aria-label={member.full_name} className="relative aspect-[3/4] overflow-hidden rounded-lg bg-neutral-50">
              {member.image ? <Image src={member.image} alt={member.full_name} fill
                sizes="(min-width: 1024px) calc((100vw - 96px) / 6), 200px" draggable={false}
                className="object-cover object-top" />
                : <div className="flex h-full items-center justify-center bg-neutral-200 text-neutral-500">
                  <UserRound size={80} strokeWidth={1} aria-hidden="true" />
                </div>}
              <div className="absolute inset-x-2 bottom-2 rounded-md border border-white/50 bg-white/75 px-2 py-3 text-center backdrop-blur-[10px]">
                <h3 className="text-mobile-label-m text-neutral-900 lg:text-desktop-label-m">{member.full_name}</h3>
                {member.job_title && <p className="mt-1 text-mobile-caption text-neutral-800 lg:text-desktop-caption">{member.job_title}</p>}
              </div>
            </article>
          </li>)}
        </ul>
      </div> : <div className="mx-auto max-w-[1204px] px-4">
        {isPending ? <SectionDataState kind="loading" title="در حال آشنایی با تیم ایران موبیکس" description="تصاویر و اطلاعات همکاران ما در حال دریافت است." />
          : isError ? <SectionDataState kind="error" title="اطلاعات تیم فعلاً در دسترس نیست" description="لطفاً کمی بعد دوباره تلاش کنید." onRetry={() => void refetch()} />
          : <SectionDataState title="به‌زودی با تیم ما آشنا می‌شوید" description="اطلاعات اعضای تیم در حال تکمیل است." />}
      </div>}
    </div>
  </section>;
}
