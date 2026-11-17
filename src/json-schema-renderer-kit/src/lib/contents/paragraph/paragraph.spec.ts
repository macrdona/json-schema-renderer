import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import {
  ContentElement,
  ElementType,
  SchemaApi,
  SystemConfigurationApi,
} from '@macrdona/json-schema-renderer-core';
import { type Mocked, vi } from 'vitest';
import { Paragraph } from './paragraph';

describe('ParagraphTests', () => {
  let fixture: ComponentFixture<Paragraph>;
  let schemaApi: Mocked<SchemaApi>;
  let systemConfigurationApi: Mocked<SystemConfigurationApi>;

  const render = (options?: Record<string, unknown>): void => {
    const element: ContentElement = {
      elementType: ElementType.Content,
      contentSelector: Paragraph.contentSelector,
      options,
    };
    fixture = TestBed.createComponent(Paragraph);
    fixture.componentRef.setInput('uiElement', element);
    fixture.detectChanges();
  };

  const paragraphs = (): NodeListOf<HTMLParagraphElement> =>
    (fixture.nativeElement as HTMLElement).querySelectorAll('p');

  beforeEach(async () => {
    schemaApi = {
      validateElementOptions: vi.fn(),
    } as unknown as Mocked<SchemaApi>;
    systemConfigurationApi = {
      getLanguageCode: vi.fn().mockReturnValue('en'),
    } as unknown as Mocked<SystemConfigurationApi>;

    await TestBed.configureTestingModule({
      imports: [Paragraph],
      schemas: [NO_ERRORS_SCHEMA],
      providers: [
        { provide: SchemaApi, useValue: schemaApi },
        { provide: SystemConfigurationApi, useValue: systemConfigurationApi },
      ],
    }).compileComponents();
  });

  it('should render the default text when no options are provided', () => {
    render();

    expect(paragraphs().length).toBe(1);
    expect(paragraphs()[0].textContent).toBe('Paragraph text.');
  });

  it('should render the default text when the options are empty', () => {
    render({});

    expect(paragraphs()[0].textContent).toBe('Paragraph text.');
  });

  it('should render the custom text', () => {
    render({ text: 'Hello world' });

    expect(paragraphs()[0].textContent).toBe('Hello world');
  });

  it('should render an empty paragraph when the text is an empty string', () => {
    render({ text: '' });

    expect(paragraphs()[0].textContent).toBe('');
  });

  test.each([{ text: 5 }, { text: true }, { text: null }, { text: ['a'] }, { text: {} }])(
    'should fall back to the default text for $text',
    ({ text }) => {
      render({ text });

      expect(paragraphs()[0].textContent).toBe('Paragraph text.');
    },
  );
});
