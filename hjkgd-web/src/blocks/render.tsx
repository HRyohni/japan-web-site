import 'server-only';

import Link from 'next/link';
import type { ReactNode } from 'react';

import {
  Band,
  Container,
  Eyebrow,
  ActionButton,
  ArrowLink,
  BlockHeading,
  type Tone,
} from '@/components/ui/primitives';
import { Motif, DomainMark } from '@/components/site/Motifs';
import { BeforeAfter } from '@/components/site/BeforeAfter';
import { CardPattern } from '@/components/site/CardPattern';
import { Reveal, CountUp, Parallax, RevealWords } from '@/components/site/motion';
import { AccentRegion } from '@/components/site/DivisionTheme';
import { getDivision, DIVISIONS } from '@/config/divisions';
import { pick, t, formatDate, type Locale } from '@/lib/i18n';
import { renderMarkdown } from '@/lib/markdown';
import { getMedia, listPosts, listSections, listPublications } from '@/lib/repo';
import type { BlockContext, BlockInstance, I18nText } from './types';

/* ---------- field helpers ---------------------------------------------- */

function text(data: Record<string, unknown>, key: string, locale: Locale): string {
  const raw = data[key];
  if (raw == null) return '';
  if (typeof raw === 'string') return raw;
  if (typeof raw === 'object') return pick(raw as I18nText, locale);
  return String(raw);
}

function plain(data: Record<string, unknown>, key: string): string {
  const raw = data[key];
  return typeof raw === 'string' ? raw : raw == null ? '' : String(raw);
}

function num(data: Record<string, unknown>, key: string, fallback: number): number {
  const raw = Number(data[key]);
  return Number.isFinite(raw) ? raw : fallback;
}

function bool(data: Record<string, unknown>, key: string, fallback = false): boolean {
  const raw = data[key];
  return typeof raw === 'boolean' ? raw : fallback;
}

function tone(data: Record<string, unknown>): Tone {
  const v = plain(data, 'tone');
  return v === 'deep' || v === 'alt' || v === 'wash' ? v : 'plain';
}

function rows(data: Record<string, unknown>, key = 'items'): Record<string, unknown>[] {
  const raw = data[key];
  return Array.isArray(raw) ? (raw as Record<string, unknown>[]) : [];
}

function imageUrl(data: Record<string, unknown>, key: string): string | null {
  const id = Number(data[key]);
  if (!Number.isInteger(id) || id <= 0) return null;
  return getMedia(id)?.url ?? null;
}

function imageAlt(data: Record<string, unknown>, key: string, locale: Locale): string {
  const id = Number(data[key]);
  if (!Number.isInteger(id) || id <= 0) return '';
  const m = getMedia(id);
  return m ? pick(m.alt, locale) : '';
}

function Prose({ markdown }: { markdown: string }) {
  if (!markdown.trim()) return null;
  return <div className="prose-hjkgd" dangerouslySetInnerHTML={{ __html: renderMarkdown(markdown) }} />;
}

/* ---------- blocks ------------------------------------------------------ */

function Hero({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const division = getDivision(ctx.divisionSlug);
  const heading = text(data, 'heading', ctx.locale);
  const img = imageUrl(data, 'image');
  const ctaLabel = text(data, 'ctaLabel', ctx.locale);
  const ctaHref = plain(data, 'ctaHref');

  return (
    <section className="relative overflow-hidden bg-[var(--bg)]">
      <div className="pointer-events-none absolute inset-0" aria-hidden>
        {/* The circle drifts up and grows as the hero scrolls away, so the
            page opens with movement rather than a static header. */}
        <Parallax speed={0.16} scale={0.22} className="absolute inset-0">
          <Motif kind={division?.mark ?? 'disc'} className="h-[118%] w-full" />
        </Parallax>
        {/* The circle sits to the right of the text, but on narrow screens it
            slides underneath it - fade it out on the reading side so the lead
            paragraph keeps its contrast. */}
        <div
          className="absolute inset-0 lg:hidden"
          style={{
            background:
              'linear-gradient(to right, var(--bg) 0%, color-mix(in srgb, var(--bg) 82%, transparent) 46%, transparent 78%)',
          }}
        />
      </div>

      <Container size="wide" className="relative py-24 md:py-32 lg:py-40">
        <div className="grid items-center gap-12 lg:grid-cols-[1.15fr_1fr]">
          <div>
            {text(data, 'eyebrow', ctx.locale) ? (
              <Reveal>
                <Eyebrow className="mb-6">{text(data, 'eyebrow', ctx.locale)}</Eyebrow>
              </Reveal>
            ) : null}

            <h1 className="display text-[clamp(2.6rem,6.4vw,5.2rem)]">
              <RevealWords text={heading} delay={80} />
            </h1>

            {text(data, 'lead', ctx.locale) ? (
              <Reveal delay={320}>
                <p className="mt-8 max-w-xl text-base leading-relaxed text-[var(--ink-muted)] md:text-lg">
                  {text(data, 'lead', ctx.locale)}
                </p>
              </Reveal>
            ) : null}

            {ctaLabel && ctaHref ? (
              <Reveal delay={430}>
                <div className="mt-10">
                  <ActionButton href={ctaHref}>{ctaLabel}</ActionButton>
                </div>
              </Reveal>
            ) : null}
          </div>

          {img ? (
            <Reveal variant="scale" delay={240}>
              <div className="drift overflow-hidden rounded-2xl shadow-2xl shadow-black/15">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img}
                  alt={imageAlt(data, 'image', ctx.locale)}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </Reveal>
          ) : null}
        </div>

        {bool(data, 'showScroll', true) ? (
          <Reveal delay={600}>
            <div className="mt-16 hidden items-center gap-3 md:flex">
              <span className="text-[0.65rem] font-bold tracking-[0.22em] text-[var(--ink-muted)]">
                {t('common.scroll', ctx.locale)}
              </span>
              <span className="scroll-cue h-[46px] w-px overflow-hidden">
                <span />
              </span>
            </div>
          </Reveal>
        ) : null}
      </Container>
    </section>
  );
}

function PageHeader({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  return (
    <Band tone="plain" className="border-b border-[var(--line)]">
      <Container className="py-16 md:py-24">
        <Reveal>
          {text(data, 'eyebrow', ctx.locale) ? (
            <Eyebrow className="mb-5">{text(data, 'eyebrow', ctx.locale)}</Eyebrow>
          ) : null}
          <h1 className="display text-[clamp(2rem,4.6vw,3.6rem)]">
            {text(data, 'heading', ctx.locale)}
          </h1>
          {text(data, 'lead', ctx.locale) ? (
            <p className="mt-6 max-w-2xl text-[var(--ink-muted)] md:text-lg">
              {text(data, 'lead', ctx.locale)}
            </p>
          ) : null}
        </Reveal>
      </Container>
    </Band>
  );
}

function Intro({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const ctaLabel = text(data, 'ctaLabel', ctx.locale);
  const ctaHref = plain(data, 'ctaHref');
  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <div className="grid gap-8 md:grid-cols-[180px_1fr] md:gap-16">
          <Reveal variant="left">
            <Eyebrow className="pt-2">{text(data, 'eyebrow', ctx.locale)}</Eyebrow>
          </Reveal>
          <Reveal delay={120}>
            <Prose markdown={text(data, 'body', ctx.locale)} />
            {ctaLabel && ctaHref ? (
              <div className="mt-10">
                <ActionButton href={ctaHref}>{ctaLabel}</ActionButton>
              </div>
            ) : null}
          </Reveal>
        </div>
      </Container>
    </Band>
  );
}

function RichText({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const wide = plain(data, 'width') === 'wide';
  const heading = text(data, 'heading', ctx.locale);
  return (
    <Band tone={tone(data)}>
      <Container size={wide ? 'default' : 'narrow'} className="py-16 md:py-24">
        <Reveal>
          {heading ? <h2 className="display mb-8 text-3xl md:text-4xl">{heading}</h2> : null}
          <Prose markdown={text(data, 'body', ctx.locale)} />
        </Reveal>
      </Container>
    </Band>
  );
}

function Quote({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const quote = text(data, 'quote', ctx.locale);
  if (!quote) return null;
  return (
    <Band tone={tone(data)}>
      <Container size="narrow" className="py-20 md:py-28">
        <Reveal>
          <figure className="text-center">
            <blockquote className="display text-2xl leading-[1.35] md:text-[2.1rem]">
              „{quote}”
            </blockquote>
            {text(data, 'attribution', ctx.locale) ? (
              <figcaption className="mt-7 text-sm font-bold tracking-wide text-[var(--accent)]">
                {text(data, 'attribution', ctx.locale)}
              </figcaption>
            ) : null}
          </figure>
        </Reveal>
      </Container>
    </Band>
  );
}

function CardGrid({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data);
  if (!items.length) return null;
  const cols = num(data, 'columns', 3);
  /**
   * Whether this grid is a picture grid at all.
   *
   * A card block where nobody attached a picture is a text block by design, and giving
   * every item a 16:10 ornament would rewrite the layout of pages that never asked for
   * one. But a block where SOME items have a picture and some do not comes out ragged —
   * those are the cards that get the ornament, so the row keeps one height.
   */
  const anyImage = items.some((item) => imageUrl(item, 'image'));
  const gridCls =
    cols === 2
      ? 'sm:grid-cols-2'
      : cols === 4
        ? 'sm:grid-cols-2 lg:grid-cols-4'
        : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading
            eyebrow={text(data, 'eyebrow', ctx.locale)}
            heading={text(data, 'heading', ctx.locale)}
            className="mb-12"
          />
        </Reveal>
        <div className={`grid gap-7 ${gridCls}`}>
          {items.map((item, i) => {
            const href = plain(item, 'href');
            const img = imageUrl(item, 'image');
            const inner = (
              <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent)] hover:shadow-2xl hover:shadow-black/[0.07]">
                {img ? (
                  <div className="overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={img}
                      alt={imageAlt(item, 'image', ctx.locale)}
                      className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                    />
                  </div>
                ) : anyImage ? (
                  <div className="overflow-hidden">
                    <CardPattern
                      seed={text(item, 'title', ctx.locale) || `${ctx.divisionSlug}-${i}`}
                      className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.06]"
                    />
                  </div>
                ) : null}
                <div className="flex flex-1 flex-col p-7">
                  {text(item, 'meta', ctx.locale) ? (
                    <p className="mb-3 text-xs font-bold tracking-widest text-[var(--accent)]">
                      {text(item, 'meta', ctx.locale)}
                    </p>
                  ) : null}
                  <h3 className="text-lg font-bold leading-snug">
                    {text(item, 'title', ctx.locale)}
                  </h3>
                  {text(item, 'text', ctx.locale) ? (
                    <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                      {text(item, 'text', ctx.locale)}
                    </p>
                  ) : null}
                  {href ? (
                    <span
                      aria-hidden
                      className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--accent)]"
                    >
                      {t('common.readMore', ctx.locale)}
                      <span className="transition-transform duration-300 group-hover:translate-x-1">
                        →
                      </span>
                    </span>
                  ) : null}
                </div>
              </article>
            );
            return (
              <Reveal key={i} delay={(i % 3) * 90}>
                {href ? (
                  <Link href={href} className="block h-full">
                    {inner}
                  </Link>
                ) : (
                  inner
                )}
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Band>
  );
}

function StatBand({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data);
  if (!items.length) return null;
  return (
    <Band tone={tone(data)}>
      <Container className="py-16 md:py-20">
        <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((item, i) => (
            <Reveal key={i} delay={i * 110}>
              <p className="display text-[clamp(2.4rem,5vw,3.6rem)] text-[var(--accent-alt)]">
                <CountUp value={plain(item, 'value')} />
              </p>
              <p className="mt-2 text-sm opacity-80">{text(item, 'label', ctx.locale)}</p>
            </Reveal>
          ))}
        </div>
      </Container>
    </Band>
  );
}

function Timeline({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data);
  if (!items.length) return null;
  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading
            eyebrow={text(data, 'eyebrow', ctx.locale)}
            heading={text(data, 'heading', ctx.locale)}
            className="mb-14"
          />
        </Reveal>
        <ol className="relative border-l border-[var(--line)] pl-8 md:pl-12">
          {items.map((item, i) => (
            <Reveal key={i} as="li" variant="left" delay={i * 70} className="relative pb-12 last:pb-0">
              <span
                aria-hidden
                className="absolute -left-[37px] top-1.5 h-3 w-3 rounded-full border-2 border-[var(--bg)] bg-[var(--accent)] md:-left-[53px]"
              />
              <p className="text-sm font-bold tracking-widest text-[var(--accent)]">
                {plain(item, 'date')}
              </p>
              <h3 className="mt-2 text-lg font-bold md:text-xl">
                {text(item, 'title', ctx.locale)}
              </h3>
              {text(item, 'text', ctx.locale) ? (
                <p className="mt-2.5 max-w-2xl leading-relaxed text-[var(--ink-muted)]">
                  {text(item, 'text', ctx.locale)}
                </p>
              ) : null}
            </Reveal>
          ))}
        </ol>
      </Container>
    </Band>
  );
}

function FeatureBand({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const img = imageUrl(data, 'image');
  const left = plain(data, 'imageSide') === 'left';
  const ctaLabel = text(data, 'ctaLabel', ctx.locale);
  const ctaHref = plain(data, 'ctaHref');

  return (
    <section className="relative overflow-hidden bg-[var(--deep)] on-deep">
      <div className="pointer-events-none absolute inset-0 opacity-25" aria-hidden>
        <Parallax speed={0.07} className="absolute inset-0">
          <Motif kind={getDivision(ctx.divisionSlug)?.mark ?? 'disc'} className="h-[120%] w-full" />
        </Parallax>
      </div>
      <Container size="wide" className="relative py-24 md:py-32">
        <div
          className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${
            left ? '' : 'lg:[&>*:first-child]:order-2'
          }`}
        >
          {img ? (
            <Reveal variant="scale">
              <div className="overflow-hidden rounded-2xl shadow-2xl shadow-black/30">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img}
                  alt={imageAlt(data, 'image', ctx.locale)}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
            </Reveal>
          ) : (
            <div aria-hidden />
          )}
          <Reveal variant={left ? 'right' : 'left'} delay={120}>
            {text(data, 'eyebrow', ctx.locale) ? (
              <Eyebrow className="mb-5">{text(data, 'eyebrow', ctx.locale)}</Eyebrow>
            ) : null}
            <h2 className="display text-3xl md:text-[2.75rem]">
              {text(data, 'heading', ctx.locale)}
            </h2>
            {text(data, 'body', ctx.locale) ? (
              <p className="mt-7 max-w-lg leading-relaxed opacity-85">
                {text(data, 'body', ctx.locale)}
              </p>
            ) : null}
            {ctaLabel && ctaHref ? (
              <div className="mt-10">
                <ActionButton href={ctaHref}>{ctaLabel}</ActionButton>
              </div>
            ) : null}
          </Reveal>
        </div>
      </Container>
    </section>
  );
}

/**
 * A whole band of the home page given over to one domain, in that domain's
 * accent. This is what keeps culture and business visibly separate while they
 * sit on the same page.
 */
function DomainBand({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const slug = plain(data, 'division');
  const division = getDivision(slug);
  if (!division) return null;

  const img = imageUrl(data, 'image');
  const left = plain(data, 'imageSide') === 'left';
  const ctaLabel = text(data, 'ctaLabel', ctx.locale);
  const ctaHref = plain(data, 'ctaHref') || `${ctx.base}/${division.path}`;
  const items = rows(data);
  const heading = text(data, 'heading', ctx.locale) || pick(division.tagline, ctx.locale);

  return (
    <AccentRegion division={division}>
      <section className="relative overflow-hidden bg-[var(--wash)]">
        {/* The circle is drawn on the right of its own viewBox, so mirror it
            when the image sits on the left. Otherwise it lands under the text
            column and swallows the body copy. */}
        <div
          className="pointer-events-none absolute inset-0 opacity-30"
          aria-hidden
          style={left ? { transform: 'scaleX(-1)' } : undefined}
        >
          <Parallax speed={0.06} className="absolute inset-0">
            <Motif kind={division.mark} className="h-[125%] w-full" />
          </Parallax>
        </div>

        <Container size="wide" className="relative py-24 md:py-32">
          <div
            className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-20 ${
              left ? '' : 'lg:[&>*:first-child]:order-2'
            }`}
          >
            {img ? (
              <Reveal variant="scale">
                <div className="overflow-hidden rounded-2xl shadow-2xl shadow-black/15">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={img}
                    alt={imageAlt(data, 'image', ctx.locale)}
                    className="aspect-[4/3] w-full object-cover"
                  />
                </div>
              </Reveal>
            ) : (
              <div aria-hidden />
            )}

            <Reveal variant={left ? 'right' : 'left'} delay={100}>
              {/* Solid disc = culture, outlined ring = business. The mark is
                  the domain's signature, so it leads the band. */}
              <DomainMark kind={division.mark} size={60} className="mb-7" />
              <Eyebrow className="mb-4">
                {text(data, 'eyebrow', ctx.locale) || pick(division.name, ctx.locale)}
              </Eyebrow>

              <h2 className="display text-[clamp(1.9rem,3.8vw,3rem)]">
                {heading.split('\n').map((line, i) => (
                  <span key={i} className="block">
                    {line}
                  </span>
                ))}
              </h2>

              <p className="mt-7 max-w-lg leading-relaxed text-[var(--ink-muted)]">
                {text(data, 'body', ctx.locale) || pick(division.intro, ctx.locale)}
              </p>

              {items.length ? (
                <ul className="mt-9 space-y-4 border-t border-[var(--line)] pt-7">
                  {items.map((item, i) => {
                    const href = plain(item, 'href');
                    const row = (
                      <>
                        <span className="font-bold">{text(item, 'title', ctx.locale)}</span>
                        {text(item, 'text', ctx.locale) ? (
                          <span className="block text-sm text-[var(--ink-muted)]">
                            {text(item, 'text', ctx.locale)}
                          </span>
                        ) : null}
                      </>
                    );
                    return (
                      <Reveal key={i} as="li" delay={180 + i * 80}>
                        {href ? (
                          <Link
                            href={href}
                            className="group flex items-start gap-3 transition-colors hover:text-[var(--accent)]"
                          >
                            <span
                              aria-hidden
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                            />
                            <span>{row}</span>
                          </Link>
                        ) : (
                          <div className="flex items-start gap-3">
                            <span
                              aria-hidden
                              className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--accent)]"
                            />
                            <span>{row}</span>
                          </div>
                        )}
                      </Reveal>
                    );
                  })}
                </ul>
              ) : null}

              <div className="mt-10">
                <ActionButton href={ctaHref}>
                  {ctaLabel || pick(division.fullName, ctx.locale)}
                </ActionButton>
              </div>
            </Reveal>
          </div>
        </Container>
      </section>
    </AccentRegion>
  );
}

function Cta({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const ctaLabel = text(data, 'ctaLabel', ctx.locale);
  const ctaHref = plain(data, 'ctaHref');
  return (
    <Band tone={tone(data)}>
      <Container className="py-16 md:py-20">
        <Reveal>
          <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
            <div>
              <h2 className="display text-2xl md:text-3xl">{text(data, 'heading', ctx.locale)}</h2>
              {text(data, 'text', ctx.locale) ? (
                <p className="mt-3 max-w-xl opacity-80">{text(data, 'text', ctx.locale)}</p>
              ) : null}
            </div>
            {ctaLabel && ctaHref ? (
              <ActionButton href={ctaHref} variant={tone(data) === 'deep' ? 'accent' : 'deep'}>
                {ctaLabel}
              </ActionButton>
            ) : null}
          </div>
        </Reveal>
      </Container>
    </Band>
  );
}

function ContactBlock({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data);
  if (!items.length) return null;
  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading heading={text(data, 'heading', ctx.locale)} className="mb-12" />
        </Reveal>
        <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <Reveal key={i} delay={(i % 3) * 90}>
              <article className="h-full rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-7 transition-colors hover:border-[var(--accent)]">
                <h3 className="text-base font-bold leading-snug">
                  {text(item, 'title', ctx.locale)}
                </h3>
                <dl className="mt-4 space-y-1.5 text-sm text-[var(--ink-muted)]">
                  {plain(item, 'address') ? <dd>{plain(item, 'address')}</dd> : null}
                  {plain(item, 'phone') ? <dd>Tel. {plain(item, 'phone')}</dd> : null}
                  {plain(item, 'fax') ? <dd>Fax. {plain(item, 'fax')}</dd> : null}
                  {plain(item, 'email') ? (
                    <dd>
                      <a
                        className="text-[var(--accent)] link-underline"
                        href={`mailto:${plain(item, 'email')}`}
                      >
                        {plain(item, 'email')}
                      </a>
                    </dd>
                  ) : null}
                  {plain(item, 'url') ? (
                    <dd>
                      <a
                        className="text-[var(--accent)] link-underline"
                        href={plain(item, 'url')}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {plain(item, 'url').replace(/^https?:\/\//, '')}
                      </a>
                    </dd>
                  ) : null}
                </dl>
              </article>
            </Reveal>
          ))}
        </div>
      </Container>
    </Band>
  );
}

function Gallery({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data).filter((i) => imageUrl(i, 'image'));
  if (!items.length) return null;
  const cols = num(data, 'columns', 3);
  const gridCls =
    cols === 2
      ? 'sm:grid-cols-2'
      : cols === 4
        ? 'grid-cols-2 lg:grid-cols-4'
        : cols === 5
          ? 'grid-cols-2 lg:grid-cols-5'
          : 'sm:grid-cols-2 lg:grid-cols-3';

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading heading={text(data, 'heading', ctx.locale)} className="mb-12" />
        </Reveal>
        <div className={`grid gap-4 ${gridCls}`}>
          {items.map((item, i) => (
            <Reveal key={i} variant="scale" delay={(i % 4) * 70}>
              <figure className="group overflow-hidden rounded-xl bg-[var(--wash)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={imageUrl(item, 'image') as string}
                  alt={text(item, 'caption', ctx.locale) || imageAlt(item, 'image', ctx.locale)}
                  className="aspect-[4/3] w-full object-cover transition-transform duration-700 group-hover:scale-[1.07]"
                />
                {text(item, 'caption', ctx.locale) ? (
                  <figcaption className="px-3 py-2.5 text-xs text-[var(--ink-muted)]">
                    {text(item, 'caption', ctx.locale)}
                  </figcaption>
                ) : null}
              </figure>
            </Reveal>
          ))}
        </div>
      </Container>
    </Band>
  );
}

function ImageText({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const img = imageUrl(data, 'image');
  const left = plain(data, 'imageSide') !== 'right';
  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <div
          className={`grid items-center gap-12 lg:grid-cols-2 lg:gap-16 ${
            left ? '' : 'lg:[&>*:first-child]:order-2'
          }`}
        >
          {img ? (
            <Reveal variant="scale">
              <div className="overflow-hidden rounded-2xl">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img}
                  alt={imageAlt(data, 'image', ctx.locale)}
                  className="w-full object-cover"
                />
              </div>
            </Reveal>
          ) : (
            <div aria-hidden />
          )}
          <Reveal variant={left ? 'right' : 'left'} delay={110}>
            {text(data, 'heading', ctx.locale) ? (
              <h2 className="display mb-6 text-2xl md:text-3xl">
                {text(data, 'heading', ctx.locale)}
              </h2>
            ) : null}
            <Prose markdown={text(data, 'body', ctx.locale)} />
          </Reveal>
        </div>
      </Container>
    </Band>
  );
}

function BeforeAfterBlock({
  data,
  ctx,
}: {
  data: Record<string, unknown>;
  ctx: BlockContext;
}) {
  const before = imageUrl(data, 'before');
  const after = imageUrl(data, 'after');
  // Both halves are required; one image alone has nothing to compare.
  if (!before || !after) return null;

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading heading={text(data, 'heading', ctx.locale)} className="mb-4" />
          {text(data, 'body', ctx.locale) ? (
            <p className="mb-10 max-w-2xl text-[var(--ink-muted)]">
              {text(data, 'body', ctx.locale)}
            </p>
          ) : (
            <div className="mb-10" />
          )}
        </Reveal>
        <Reveal variant="scale" delay={90}>
          <BeforeAfter
            beforeUrl={before}
            afterUrl={after}
            beforeAlt={imageAlt(data, 'before', ctx.locale)}
            afterAlt={imageAlt(data, 'after', ctx.locale)}
            beforeLabel={text(data, 'beforeLabel', ctx.locale)}
            afterLabel={text(data, 'afterLabel', ctx.locale)}
            ratio={plain(data, 'ratio') || '16 / 10'}
          />
        </Reveal>
      </Container>
    </Band>
  );
}

function FileList({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const items = rows(data);
  if (!items.length) return null;
  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading heading={text(data, 'heading', ctx.locale)} className="mb-10" />
        </Reveal>
        <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
          {items.map((item, i) => {
            const href = plain(item, 'href');
            return (
              <Reveal key={i} as="li" delay={(i % 6) * 55}>
                <a
                  href={href || '#'}
                  target={/^https?:\/\//.test(href) ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between gap-6 py-5 transition-colors hover:text-[var(--accent)]"
                >
                  <span className="flex items-baseline gap-4">
                    <span className="font-bold">{text(item, 'title', ctx.locale)}</span>
                    {text(item, 'meta', ctx.locale) ? (
                      <span className="text-xs text-[var(--ink-muted)]">
                        {text(item, 'meta', ctx.locale)}
                      </span>
                    ) : null}
                  </span>
                  <span
                    aria-hidden
                    className="shrink-0 text-sm font-bold text-[var(--accent)] transition-transform duration-300 group-hover:translate-x-1"
                  >
                    ↓ PDF
                  </span>
                </a>
              </Reveal>
            );
          })}
        </ul>
      </Container>
    </Band>
  );
}

/* ---------- dynamic blocks --------------------------------------------- */

function NewsList({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const limit = num(data, 'limit', 3);
  const scope = plain(data, 'scope');
  const wantDivision =
    scope === 'all' || ctx.divisionSlug === 'site' ? undefined : ctx.divisionSlug;

  const posts = listPosts({ division: wantDivision, status: 'published', limit });
  if (!posts.length) return null;

  const asRows = plain(data, 'layout') === 'rows';

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <div className="mb-12 flex flex-wrap items-end justify-between gap-6">
            <BlockHeading
              eyebrow={text(data, 'eyebrow', ctx.locale) || t('news.eyebrow', ctx.locale)}
              heading={text(data, 'heading', ctx.locale) || t('news.latest', ctx.locale)}
            />
            {bool(data, 'showAllLink', true) ? (
              <ArrowLink href={`${ctx.base}/vijesti`}>{t('common.allNews', ctx.locale)}</ArrowLink>
            ) : null}
          </div>
        </Reveal>

        {asRows ? (
          <ul className="divide-y divide-[var(--line)] border-y border-[var(--line)]">
            {posts.map((p, i) => (
              <Reveal key={p.id} as="li" delay={i * 60}>
                <Link
                  href={`${ctx.base}/vijesti/${p.slug}`}
                  className="group flex flex-col gap-2 py-6 sm:flex-row sm:items-baseline sm:gap-8"
                >
                  <time
                    dateTime={p.publishedAt ?? undefined}
                    className="shrink-0 text-sm font-bold tracking-wide text-[var(--accent)] sm:w-40"
                  >
                    {p.publishedAt ? formatDate(p.publishedAt, ctx.locale) : ''}
                  </time>
                  <span className="font-bold leading-snug transition-colors group-hover:text-[var(--accent)]">
                    {pick(p.title, ctx.locale)}
                  </span>
                </Link>
              </Reveal>
            ))}
          </ul>
        ) : (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {posts.map((p, i) => {
              const d = getDivision(p.division === 'both' ? 'kulturno' : p.division);
              const card = (
                <Link href={`${ctx.base}/vijesti/${p.slug}`} className="block h-full">
                  <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--bg)] transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent)] hover:shadow-2xl hover:shadow-black/[0.07]">
                    <div className="overflow-hidden">
                      {p.cover ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={p.cover.url}
                          alt={pick(p.cover.alt, ctx.locale)}
                          className="aspect-[16/10] w-full object-cover transition-transform duration-700 group-hover:scale-[1.06]"
                        />
                      ) : (
                        <CardPattern
                          seed={p.slug}
                          className="aspect-[16/10] w-full transition-transform duration-700 group-hover:scale-[1.06]"
                        />
                      )}
                    </div>
                    <div className="flex flex-1 flex-col p-7">
                      <div className="flex items-center gap-3 text-xs font-bold tracking-widest">
                        <span className="text-[var(--accent)]">
                          {p.publishedAt ? formatDate(p.publishedAt, ctx.locale) : ''}
                        </span>
                        {d && ctx.divisionSlug === 'site' ? (
                          <span className="text-[var(--ink-muted)]">
                            {pick(d.name, ctx.locale)}
                          </span>
                        ) : null}
                      </div>
                      <h3 className="mt-3 text-lg font-bold leading-snug">
                        {pick(p.title, ctx.locale)}
                      </h3>
                      {pick(p.excerpt, ctx.locale) ? (
                        <p className="mt-3 flex-1 text-sm leading-relaxed text-[var(--ink-muted)]">
                          {pick(p.excerpt, ctx.locale)}
                        </p>
                      ) : null}
                    </div>
                  </article>
                </Link>
              );

              return (
                <Reveal key={p.id} delay={(i % 3) * 90}>
                  {d && ctx.divisionSlug === 'site' ? (
                    <AccentRegion division={d}>{card}</AccentRegion>
                  ) : (
                    card
                  )}
                </Reveal>
              );
            })}
          </div>
        )}
      </Container>
    </Band>
  );
}

function SectionList({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const scope = plain(data, 'scope');
  const wantDivision =
    scope === 'all' || ctx.divisionSlug === 'site' ? undefined : ctx.divisionSlug;
  const sections = listSections(wantDivision).filter((s) => s.status === 'published');
  if (!sections.length) return null;

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading
            eyebrow={text(data, 'eyebrow', ctx.locale)}
            heading={text(data, 'heading', ctx.locale)}
            className="mb-12"
          />
        </Reveal>
        <div className="grid gap-7 sm:grid-cols-2">
          {sections.map((s, i) => {
            const d = getDivision(s.division);
            const card = (
              <Link href={`${ctx.base}/sekcije/${s.slug}`} className="block h-full">
                <article className="group flex h-full flex-col rounded-2xl border border-[var(--line)] bg-[var(--bg)] p-8 transition-all duration-500 hover:-translate-y-1.5 hover:border-[var(--accent)] hover:shadow-2xl hover:shadow-black/[0.07]">
                  {d && ctx.divisionSlug === 'site' ? (
                    <span className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[var(--accent)]">
                      <span aria-hidden className="h-1.5 w-1.5 rounded-full bg-[var(--accent)]" />
                      {pick(d.name, ctx.locale)}
                    </span>
                  ) : null}
                  <h3 className="text-xl font-bold leading-snug">{pick(s.name, ctx.locale)}</h3>
                  {s.lead ? (
                    <p className="mt-2 text-sm text-[var(--ink-muted)]">
                      <span className="font-bold text-[var(--accent)]">{s.lead}</span>
                      {pick(s.leadRole, ctx.locale) ? <> · {pick(s.leadRole, ctx.locale)}</> : null}
                    </p>
                  ) : null}
                  <span
                    aria-hidden
                    className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[var(--accent)]"
                  >
                    {t('common.readMore', ctx.locale)}
                    <span className="transition-transform duration-300 group-hover:translate-x-1">
                      →
                    </span>
                  </span>
                </article>
              </Link>
            );
            return (
              <Reveal key={s.id} delay={(i % 2) * 90}>
                {d && ctx.divisionSlug === 'site' ? (
                  <AccentRegion division={d}>{card}</AccentRegion>
                ) : (
                  card
                )}
              </Reveal>
            );
          })}
        </div>
      </Container>
    </Band>
  );
}

function PublicationList({ data, ctx }: { data: Record<string, unknown>; ctx: BlockContext }) {
  const limit = num(data, 'limit', 0);
  const pubs = listPublications(limit > 0 ? limit : undefined);
  if (!pubs.length) return null;

  return (
    <Band tone={tone(data)}>
      <Container className="py-20 md:py-28">
        <Reveal>
          <BlockHeading
            eyebrow={text(data, 'eyebrow', ctx.locale)}
            heading={text(data, 'heading', ctx.locale)}
            className="mb-10"
          />
        </Reveal>
        <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
          {pubs.map((p, i) => (
            <Reveal key={p.id} as="li" delay={(i % 6) * 50} className="border-b border-[var(--line)]">
              <a
                href={p.fileUrl || '#'}
                target="_blank"
                rel="noopener noreferrer"
                className="group flex items-center justify-between gap-4 py-4 transition-colors hover:text-[var(--accent)]"
              >
                <span className="font-bold">{pick(p.title, ctx.locale)}</span>
                <span
                  aria-hidden
                  className="shrink-0 text-xs font-bold text-[var(--accent)] transition-transform duration-300 group-hover:translate-x-1"
                >
                  PDF →
                </span>
              </a>
            </Reveal>
          ))}
        </ul>
      </Container>
    </Band>
  );
}

/* ---------- dispatch ---------------------------------------------------- */

type Renderer = (props: { data: Record<string, unknown>; ctx: BlockContext }) => ReactNode;

const RENDERERS: Record<string, Renderer> = {
  hero: Hero,
  pageHeader: PageHeader,
  intro: Intro,
  richText: RichText,
  quote: Quote,
  cardGrid: CardGrid,
  statBand: StatBand,
  timeline: Timeline,
  featureBand: FeatureBand,
  domainBand: DomainBand,
  cta: Cta,
  contactBlock: ContactBlock,
  gallery: Gallery,
  imageText: ImageText,
  beforeAfter: BeforeAfterBlock,
  fileList: FileList,
  newsList: NewsList,
  sectionList: SectionList,
  publicationList: PublicationList,
};

/** Render one stored block. Unknown types are skipped rather than crashing. */
export function RenderBlock({ block, ctx }: { block: BlockInstance; ctx: BlockContext }) {
  const Component = RENDERERS[block.type];
  if (!Component) return null;
  return <Component data={block.data ?? {}} ctx={ctx} />;
}

export function RenderBlocks({ blocks, ctx }: { blocks: BlockInstance[]; ctx: BlockContext }) {
  return (
    <>
      {blocks.map((b) => (
        <RenderBlock key={b.id} block={b} ctx={ctx} />
      ))}
    </>
  );
}

export { DIVISIONS };
