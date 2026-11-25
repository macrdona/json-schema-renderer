import { JsonSchema } from './json-schema';
import { UiSchema } from './ui-schema';
import { ViewModelSchema } from './view-model-schema';

export interface ViewDefinition {
  viewDataSchema: JsonSchema;
  supplementalDataSchema?: JsonSchema;
  uiSchema: UiSchema;
  viewModelSchema?: ViewModelSchema;
}
