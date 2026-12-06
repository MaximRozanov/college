import Image from "next/image";

import { Container } from "@/src/components/Container";
import type { Post, PostBlock } from "@/src/lib/api/types";

interface PostContentProps {
  /** Публикация из getPost(): обложка и блоки содержимого */
  post: Post;
}

/**
 * Текст публикации — обложка и блоки Editor.js.
 *
 * Бэкенд хранит содержимое новости как Editor.js: абзацы, заголовки, списки,
 * цитаты и картинки. Адаптер (adaptPostContent) уже очистил текст от HTML и
 * привёл блоки к простой форме, поэтому здесь нет dangerouslySetInnerHTML —
 * только заранее известные типы. Незнакомый тип рисуется как абзац (если у него
 * есть текст) или пропускается: вёрстка не должна ломаться из-за нового блока
 * в CMS.
 *
 * Обложка выводится первой и без оптимизации next/image: URL приходит с
 * бэкенда (внешнее хранилище с подписью в query), а unoptimized не требует
 * remotePatterns в next.config.ts и не ломается, когда срок подписи истекает.
 */
export function PostContent({ post }: PostContentProps) {
  if (!post.coverImage && post.content.length === 0) {
    return null;
  }

  return (
    <section className="py-12 sm:py-16">
      <Container className="max-w-3xl">
        <article className="rounded-2xl bg-white p-6 ring-1 ring-brand-dark/10 sm:p-10">
          {post.coverImage && (
            <div className="relative mb-8 aspect-video overflow-hidden rounded-xl bg-brand-dark/5">
              <Image
                src={post.coverImage}
                alt=""
                fill
                unoptimized
                sizes="(min-width: 768px) 720px, 100vw"
                className="object-cover"
              />
            </div>
          )}

          {post.content.map((block, index) => (
            <PostBlockView key={`${block.kind}-${index}`} block={block} />
          ))}
        </article>
      </Container>
    </section>
  );
}

/** Один блок содержимого: оформление зависит только от kind. */
function PostBlockView({ block }: { block: PostBlock }) {
  switch (block.kind) {
    case "header": {
      if (block.text === null) {
        return null;
      }

      const Heading = block.level >= 3 ? "h3" : "h2";

      return (
        <Heading className="mt-8 text-xl leading-snug font-bold text-brand-dark first:mt-0 sm:text-2xl">
          {block.text}
        </Heading>
      );
    }

    case "list": {
      if (block.items.length === 0) {
        return null;
      }

      const List = block.ordered ? "ol" : "ul";

      return (
        <List
          className={
            block.ordered
              ? "mt-5 list-decimal space-y-2 pl-6 text-base leading-relaxed text-brand-black/80"
              : "mt-5 list-disc space-y-2 pl-6 text-base leading-relaxed text-brand-black/80"
          }
        >
          {block.items.map((item, index) => (
            <li key={`${item}-${index}`}>{item}</li>
          ))}
        </List>
      );
    }

    case "quote": {
      if (block.text === null) {
        return null;
      }

      return (
        <figure className="mt-6 border-l-4 border-brand-blue pl-5">
          <blockquote className="text-lg leading-relaxed text-brand-dark italic">
            {block.text}
          </blockquote>

          {block.caption && (
            <figcaption className="mt-2 text-sm text-brand-black/50">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    case "image": {
      if (block.url === null) {
        return null;
      }

      return (
        <figure className="mt-6">
          <div className="relative aspect-video overflow-hidden rounded-xl bg-brand-dark/5">
            <Image
              src={block.url}
              alt={block.caption ?? ""}
              fill
              unoptimized
              sizes="(min-width: 768px) 720px, 100vw"
              className="object-cover"
            />
          </div>

          {block.caption && (
            <figcaption className="mt-2 text-sm text-brand-black/50">
              {block.caption}
            </figcaption>
          )}
        </figure>
      );
    }

    default:
      return block.text ? (
        <p className="mt-5 text-base leading-relaxed text-brand-black/80">
          {block.text}
        </p>
      ) : null;
  }
}
