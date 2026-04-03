import { marked, Renderer, type Tokens } from 'marked';
import DOMPurify from 'dompurify';

export class MarkdownService {
  private renderer: Renderer;

  constructor() {
    this.renderer = new Renderer();
    this.setupRenderer();
    this.setupExtensions();
  }

  private setupRenderer(): void {
    // Custom link rendering for @user mentions
    const originalLink = this.renderer.link;
    this.renderer.link = function (token: Tokens.Link) {
      const result = originalLink.call(this, token);
      return result;
    };

    // Custom image rendering with lazy loading
    this.renderer.image = function (token: Tokens.Image) {
      const alt = token.text || '';
      const src = token.href || '';
      const title = token.title || '';
      return `<img src="${src}" alt="${alt}" title="${title}" loading="lazy" class="max-w-full rounded-lg my-6" />`;
    };

    // Custom code block with JetBrains Mono
    this.renderer.code = function (token: Tokens.Code) {
      const code = token.text;
      const lang = token.lang || '';
      return `<pre class="bg-surface-container-low rounded-lg p-6 font-mono text-sm overflow-x-auto my-6"><code class="language-${lang}">${code}</code></pre>`;
    };

    // Custom blockquote
    this.renderer.blockquote = function (token: Tokens.Blockquote) {
      const body = this.parser.parse(token.tokens);
      return `<blockquote class="border-l-4 border-primary-fixed pl-6 py-2 italic text-xl text-on-surface-variant/60 font-medium my-8">${body}</blockquote>`;
    };

    // Custom heading
    this.renderer.heading = function (token: Tokens.Heading) {
      const text = this.parser.parseInline(token.tokens);
      const level = token.depth;
      const sizes: Record<number, string> = {
        1: 'text-3xl font-semibold mt-10 mb-6',
        2: 'text-2xl font-semibold mt-8 mb-4 pt-4',
        3: 'text-xl font-semibold mt-6 mb-3',
        4: 'text-lg font-semibold mt-4 mb-2',
        5: 'text-base font-medium mt-3 mb-2',
        6: 'text-sm font-medium mt-2 mb-1',
      };
      return `<h${level} class="font-sans text-on-surface ${sizes[level] || ''}">${text}</h${level}>`;
    };

    // Custom table
    this.renderer.table = function (token: Tokens.Table) {
      const headerCells = token.header.map((cell: Tokens.TableCell) => {
        const text = this.parser.parseInline(cell.tokens);
        return `<th class="py-3 font-sans text-sm uppercase tracking-wider text-on-surface-variant/60">${text}</th>`;
      }).join('');
      const rows = token.rows.map((row: Tokens.TableCell[]) => {
        const cells = row.map((cell: Tokens.TableCell) => {
          const text = this.parser.parseInline(cell.tokens);
          return `<td class="py-3 font-medium">${text}</td>`;
        }).join('');
        return `<tr class="border-b border-outline-variant/10">${cells}</tr>`;
      }).join('');
      return `<table class="w-full text-left border-collapse my-6">
        <thead><tr class="border-b border-outline-variant/30">${headerCells}</tr></thead>
        <tbody>${rows}</tbody>
      </table>`;
    };
  }

  private setupExtensions(): void {
    // Parse @username mentions
    const usernameExtension = {
      name: 'username',
      level: 'inline' as const,
      start(src: string) {
        return src.match(/@[\w.-]+/)?.index;
      },
      tokenizer(src: string) {
        const match = /^@([\w.-]+)/.exec(src);
        if (match) {
          return {
            type: 'username',
            raw: match[0],
            username: match[1],
          };
        }
        return undefined;
      },
      renderer(token: any) {
        return `<a href="/@${token.username}" class="text-primary font-medium hover:underline">@${token.username}</a>`;
      },
    };

    marked.use({ extensions: [usernameExtension] });
    marked.setOptions({
      renderer: this.renderer,
      gfm: true,
      breaks: true,
    });
  }

  render(markdown: string): string {
    if (!markdown) return '';

    // Pre-process: handle YouTube embeds
    let processed = markdown.replace(
      /(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/watch\?v=|youtu\.be\/)([\w-]+)(?:\S+)?/g,
      '<div class="aspect-video my-6 rounded-lg overflow-hidden"><iframe src="https://www.youtube.com/embed/$1" frameborder="0" allowfullscreen class="w-full h-full"></iframe></div>'
    );

    // Pre-process: handle 3speak embeds
    processed = processed.replace(
      /(?:https?:\/\/)?3speak\.tv\/watch\?v=([\w.-]+)\/([\w.-]+)/g,
      '<div class="aspect-video my-6 rounded-lg overflow-hidden"><iframe src="https://3speak.tv/embed?v=$1/$2" frameborder="0" allowfullscreen class="w-full h-full"></iframe></div>'
    );

    // Render markdown
    const html = marked.parse(processed) as string;

    // Sanitize HTML
    const clean = DOMPurify.sanitize(html, {
      ALLOWED_TAGS: [
        'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'p', 'br', 'hr',
        'strong', 'em', 'u', 's', 'del', 'ins',
        'a', 'img', 'figure', 'figcaption',
        'ul', 'ol', 'li',
        'blockquote', 'pre', 'code',
        'table', 'thead', 'tbody', 'tr', 'th', 'td',
        'div', 'span', 'iframe',
        'sup', 'sub', 'center',
      ],
      ALLOWED_ATTR: [
        'href', 'src', 'alt', 'title', 'class', 'id',
        'loading', 'frameborder', 'allowfullscreen',
        'target', 'rel', 'width', 'height',
      ],
      ALLOW_DATA_ATTR: false,
    });

    return clean;
  }

  renderPlainText(markdown: string, maxLength: number = 200): string {
    if (!markdown) return '';
    const html = marked.parse(markdown) as string;
    const text = html.replace(/<[^>]*>/g, '').trim();
    if (text.length > maxLength) {
      return text.substring(0, maxLength) + '...';
    }
    return text;
  }
}
