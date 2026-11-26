import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { JsonSchemaForm, JsonSchemaView } from '@macrdona/json-schema-renderer-core';
import { DataSourceApi } from '@macrdona/json-schema-renderer-kit';
import {
  DemoPageTitle,
  ReadyStateLabel,
  SectionActionLabel,
  SectionMode,
  type SectionModeValue,
  ToggleSectionId,
} from '../../constants';
import {
  registerToggleSectionsDataSources,
  toggleSections,
  type ToggleSectionFixture,
} from '../../schemas';
import { demoSystemConfiguration } from '../../schemas/system-configuration';

@Component({
  selector: 'app-view-form-toggle',
  imports: [JsonSchemaForm, JsonSchemaView],
  templateUrl: './view-form-toggle.html',
  styleUrl: './view-form-toggle.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [DataSourceApi],
})
export class ViewFormTogglePage {
  constructor() {
    registerToggleSectionsDataSources(inject(DataSourceApi));
  }

  protected readonly DemoPageTitle = DemoPageTitle;
  protected readonly ReadyStateLabel = ReadyStateLabel;
  protected readonly SectionActionLabel = SectionActionLabel;
  protected readonly SectionMode = SectionMode;
  protected readonly sections = toggleSections;
  protected readonly systemConfiguration = demoSystemConfiguration;

  private readonly modes = signal<Record<string, SectionModeValue>>({
    [ToggleSectionId.Profile]: SectionMode.View,
    [ToggleSectionId.Preferences]: SectionMode.View,
    [ToggleSectionId.LineItems]: SectionMode.View,
  });

  private readonly ready = signal<Record<string, boolean>>({
    [ToggleSectionId.Profile]: false,
    [ToggleSectionId.Preferences]: false,
    [ToggleSectionId.LineItems]: false,
  });

  protected modeFor(section: ToggleSectionFixture): SectionModeValue {
    return this.modes()[section.id] ?? SectionMode.View;
  }

  protected isEditing(section: ToggleSectionFixture): boolean {
    return this.modeFor(section) === SectionMode.Form;
  }

  protected isReady(section: ToggleSectionFixture): boolean {
    return this.ready()[section.id] === true;
  }

  protected actionLabel(section: ToggleSectionFixture): string {
    return this.isEditing(section) ? SectionActionLabel.Done : SectionActionLabel.Edit;
  }

  protected toggleSection(section: ToggleSectionFixture): void {
    const nextMode =
      this.modeFor(section) === SectionMode.View ? SectionMode.Form : SectionMode.View;

    this.modes.update((current) => ({ ...current, [section.id]: nextMode }));
    this.ready.update((current) => ({ ...current, [section.id]: false }));
  }

  protected onViewReady(section: ToggleSectionFixture): void {
    this.ready.update((current) => ({ ...current, [section.id]: true }));
  }

  protected onFormReady(section: ToggleSectionFixture): void {
    this.ready.update((current) => ({ ...current, [section.id]: true }));
  }
}
