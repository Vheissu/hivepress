import type {
  IHivePressTheme,
  IThemeManifest,
  IPluginContext,
  IThemeCustomizerSchema,
} from '@hivepress/core';

/**
 * The Modern Archivist — Default HivePress Theme
 *
 * A high-end digital publication aesthetic with warm neutrals,
 * editorial typography, and tonal depth over structural lines.
 */
export class DefaultTheme implements IHivePressTheme {
  readonly manifest: IThemeManifest = {
    id: 'hivepress-default',
    name: 'The Modern Archivist',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'The default HivePress theme. A high-end digital publication aesthetic with warm neutrals and editorial typography.',
    minCoreVersion: '0.1.0',
    supportsDarkMode: false,
    supportsLightMode: true,
    cssFile: 'styles/theme.css',
  };

  private linkElement: HTMLLinkElement | null = null;

  async activate(_context: IPluginContext): Promise<void> {
    // Inject theme CSS into the document head
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = new URL('./styles/theme.css', import.meta.url).href;
    link.id = 'hp-theme-css';
    document.head.appendChild(link);
    this.linkElement = link;
  }

  deactivate(): void {
    if (this.linkElement) {
      this.linkElement.remove();
      this.linkElement = null;
    } else {
      const link = document.getElementById('hp-theme-css');
      if (link) link.remove();
    }
  }

  getCustomizerSchema(): IThemeCustomizerSchema {
    return {
      sections: [
        {
          id: 'colors',
          label: 'Colors',
          fields: [
            {
              id: 'primary-color',
              label: 'Primary Color',
              type: 'color',
              cssVar: '--color-primary',
              defaultValue: '#3525cd',
            },
            {
              id: 'primary-container-color',
              label: 'Primary Accent',
              type: 'color',
              cssVar: '--color-primary-container',
              defaultValue: '#4f46e5',
            },
            {
              id: 'surface-color',
              label: 'Background Color',
              type: 'color',
              cssVar: '--color-surface',
              defaultValue: '#f9f9f7',
            },
            {
              id: 'surface-container-low',
              label: 'Sidebar Color',
              type: 'color',
              cssVar: '--color-surface-container-low',
              defaultValue: '#f4f4f2',
            },
          ],
        },
        {
          id: 'typography',
          label: 'Typography',
          fields: [
            {
              id: 'heading-font',
              label: 'Heading Font',
              type: 'select',
              cssVar: '--font-serif',
              options: [
                { label: 'Newsreader', value: '"Newsreader", Georgia, serif' },
                { label: 'Playfair Display', value: '"Playfair Display", Georgia, serif' },
                { label: 'Merriweather', value: '"Merriweather", Georgia, serif' },
                { label: 'Lora', value: '"Lora", Georgia, serif' },
              ],
              defaultValue: '"Newsreader", Georgia, serif',
            },
            {
              id: 'body-font',
              label: 'Body Font',
              type: 'select',
              cssVar: '--font-sans',
              options: [
                { label: 'Inter', value: '"Inter", system-ui, sans-serif' },
                { label: 'DM Sans', value: '"DM Sans", system-ui, sans-serif' },
                { label: 'Plus Jakarta Sans', value: '"Plus Jakarta Sans", system-ui, sans-serif' },
              ],
              defaultValue: '"Inter", system-ui, sans-serif',
            },
            {
              id: 'code-font',
              label: 'Code / Financial Font',
              type: 'select',
              cssVar: '--font-mono',
              options: [
                { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
                { label: 'Fira Code', value: '"Fira Code", monospace' },
                { label: 'Source Code Pro', value: '"Source Code Pro", monospace' },
              ],
              defaultValue: '"JetBrains Mono", monospace',
            },
          ],
        },
        {
          id: 'layout',
          label: 'Layout',
          fields: [
            {
              id: 'content-width',
              label: 'Content Width',
              type: 'range',
              cssVar: '--content-max-width',
              min: 960,
              max: 1440,
              step: 40,
              defaultValue: 1280,
            },
            {
              id: 'card-radius',
              label: 'Card Radius',
              type: 'range',
              cssVar: '--radius-lg',
              min: 0,
              max: 24,
              step: 2,
              defaultValue: 8,
            },
            {
              id: 'button-radius',
              label: 'Button Radius',
              type: 'range',
              cssVar: '--radius-md',
              min: 0,
              max: 16,
              step: 2,
              defaultValue: 6,
            },
          ],
        },
      ],
    };
  }
}

export default DefaultTheme;
