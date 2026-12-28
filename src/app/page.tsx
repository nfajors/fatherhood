import Image from "next/image";
import Link from "next/link";
import closeUp from "@/assets/home/close-up.jpg";
import cuddle from "@/assets/home/cuddle.jpg";
import hug from "@/assets/home/hug.jpg";
import piggyback from "@/assets/home/piggyback.jpg";
import shoulders from "@/assets/home/shoulders.jpg";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { SITE } from "@/lib/config";
import { currentRegion } from "@/lib/region-server";
import { formatPrice, priceFor } from "@/lib/regions";

export const dynamic = "force-dynamic";

/** Stock photos (sources in src/assets/home/README.md). `position` keeps the faces in the crop. */
const PHOTOS = [
  { src: hug, alt: "A father hugging his laughing son outdoors", position: "50% 25%" },
  { src: closeUp, alt: "A smiling father with his laughing toddler leaning over his shoulder", position: "50% 30%" },
  { src: cuddle, alt: "A father and daughter laughing together on the floor at home", position: "42% 50%" },
  { src: piggyback, alt: "A father laughing as his son climbs on his back", position: "50% 30%" },
];

export default async function HomePage() {
  const region = await currentRegion();
  const annual = formatPrice(priceFor("annual", region.currency), region.currency, region.locale);
  return (
    <>
      <section className="bg-navy-950 text-white">
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 sm:py-20 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="text-sm font-semibold uppercase tracking-widest text-gold-400">An academy for fathers</p>
            <h1 className="mt-4 max-w-3xl text-4xl font-semibold text-white sm:text-6xl">
              Become the father your children need.
            </h1>
            <p className="mt-6 max-w-2xl text-lg text-white/75">
              Rigorous, practical video courses grounded in research and lived experience, from the author of{" "}
              <em>{SITE.bookTitle}</em> and fathers who have walked the road.
            </p>
            <div className="mt-10 flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/pricing">Join for {annual}/year</Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="border-white/30 text-white hover:bg-white/10">
                <Link href="/community">Watch free stories</Link>
              </Button>
            </div>
          </div>
          <Image
            src={shoulders}
            alt="A father laughing with his daughter on his shoulders"
            priority
            placeholder="blur"
            sizes="(min-width: 480px) 460px, 100vw"
            className="mx-auto aspect-square w-full max-w-md rounded-lg object-cover object-[50%_45%] lg:aspect-[4/5] lg:max-w-none lg:object-[50%_58%]"
          />
        </div>
      </section>

      <section aria-label="Fathers and their children" className="mx-auto max-w-6xl px-4 pt-16 sm:px-6">
        <div className="grid grid-cols-2 gap-3 sm:gap-6 lg:grid-cols-4">
          {PHOTOS.map((photo) => (
            <Image
              key={photo.alt}
              src={photo.src}
              alt={photo.alt}
              placeholder="blur"
              sizes="(min-width: 1024px) 270px, 50vw"
              className="aspect-[4/5] w-full rounded-lg object-cover"
              style={{ objectPosition: photo.position }}
            />
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-6 px-4 py-16 sm:px-6 md:grid-cols-3">
        <Card>
          <CardTitle>Professional Academy</CardTitle>
          <CardDescription>
            Structured courses with workbooks and reflection exercises. Lessons of 8 to 20 minutes you can finish
            between bedtime and lights out.
          </CardDescription>
        </Card>
        <Card>
          <CardTitle>Community Voices</CardTitle>
          <CardDescription>
            Short, honest videos from approved fathers: what they wish they had known, and what they are learning
            now. Free for everyone.
          </CardDescription>
        </Card>
        <Card>
          <CardTitle>{SITE.bookTitle}</CardTitle>
          <CardDescription>
            Companion courses that go deeper into the book&apos;s case studies, with early access for readers.
          </CardDescription>
        </Card>
      </section>
    </>
  );
}
