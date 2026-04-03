import type { IContainer } from 'aurelia';
import type {
  IHivePressPlugin,
  IPluginManifest,
  IPluginContext,
  IPluginSettingsDefinition,
} from '@hivepress/core';
import { EditorService } from './services/editor-service.js';
import { HpEditor } from './components/hp-editor.js';
import { HpCommunitySelector } from './components/hp-community-selector.js';

/**
 * Post Editor Plugin
 *
 * Provides a full-featured markdown editor with live preview,
 * community selection, tag management, beneficiary configuration,
 * and reward type selection.
 */
export class EditorPlugin implements IHivePressPlugin {
  readonly manifest: IPluginManifest = {
    id: 'hivepress-editor',
    name: 'Post Editor',
    version: '0.1.0',
    author: 'HivePress',
    description:
      'Full-featured markdown editor with live preview, image upload, community selector, and post settings.',
    minCoreVersion: '0.1.0',
    categories: ['content', 'editor'],
  };

  register(container: IContainer): void {
    container.register(
      EditorService,
    );
  }

  activate(context: IPluginContext): void {
    // Register editor route
    context.routes.add({
      path: 'editor',
      component: HpEditor,
      title: 'New Post',
    });

    // Register edit-existing-post route
    context.routes.add({
      path: 'editor/:author/:permlink',
      component: HpEditor,
      title: 'Edit Post',
    });

    // Add "Create Post" to the primary menu
    context.menus.addItem('primary', {
      id: 'create-post',
      label: 'Create Post',
      icon: 'add',
      url: '/editor',
      order: 100,
      requiredAuth: true,
    });

    // Register editor toolbar items via hooks
    context.hooks.addAction('editor:toolbar:init', () => {
      // Toolbar items are defined within the editor component itself
    });

    // Register components so other plugins can override
    context.components.override('hp-editor', HpEditor);
    context.components.override('hp-community-selector', HpCommunitySelector);
  }

  deactivate(context: IPluginContext): void {
    context.routes.remove('editor');
    context.routes.remove('editor/:author/:permlink');
    context.menus.removeItem('primary', 'create-post');
  }

  getSettings(): IPluginSettingsDefinition {
    return {
      sections: [
        {
          id: 'editor-defaults',
          label: 'Editor Defaults',
          fields: [
            {
              id: 'default-reward-type',
              label: 'Default Reward Type',
              type: 'select',
              defaultValue: '50_50',
              options: [
                { label: '50% HBD / 50% HP', value: '50_50' },
                { label: '100% HP', value: '100_percent' },
                { label: 'Decline Payout', value: 'decline' },
              ],
              description: 'The default reward split for new posts.',
            },
            {
              id: 'auto-save-interval',
              label: 'Auto-Save Interval (seconds)',
              type: 'number',
              defaultValue: 30,
              description: 'How often drafts are auto-saved locally.',
            },
            {
              id: 'default-beneficiary',
              label: 'Default Beneficiary Account',
              type: 'text',
              defaultValue: '',
              description: 'Account to receive a portion of post rewards.',
            },
            {
              id: 'default-beneficiary-weight',
              label: 'Default Beneficiary Weight (%)',
              type: 'number',
              defaultValue: 0,
              description: 'Percentage of rewards for the default beneficiary (0-100).',
            },
          ],
        },
      ],
    };
  }
}

export default EditorPlugin;
