import { NO_ERRORS_SCHEMA } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { StatusGlyph, StatusKind } from './status-glyph';

describe('StatusGlyphTests', () => {
  let fixture: ComponentFixture<StatusGlyph>;

  const render = (kind: unknown): SVGSVGElement => {
    fixture = TestBed.createComponent(StatusGlyph);
    fixture.componentRef.setInput('kind', kind);
    fixture.detectChanges();

    return (fixture.nativeElement as HTMLElement).querySelector('svg') as SVGSVGElement;
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [StatusGlyph],
      schemas: [NO_ERRORS_SCHEMA],
    }).compileComponents();
  });

  it('should render an svg on a 20 by 20 grid', () => {
    const svg = render(StatusKind.Info);

    expect(svg.getAttribute('viewBox')).toBe('0 0 20 20');
    expect(svg.classList.contains('icon')).toBe(true);
  });

  test.each(Object.values(StatusKind))(
    'should hide the %s glyph from assistive technology',
    (kind) => {
      const svg = render(kind);

      expect(svg.getAttribute('aria-hidden')).toBe('true');
    },
  );

  test.each([
    { kind: StatusKind.Info, shapes: 3, marker: 'M10 9v5' },
    { kind: StatusKind.Warning, shapes: 3, marker: 'M10 2.75 18 16.5H2Z' },
    { kind: StatusKind.Success, shapes: 2, marker: 'm6.5 10.25 2.5 2.5 4.5-5' },
    { kind: StatusKind.Error, shapes: 2, marker: 'm7.25 7.25 5.5 5.5m0-5.5-5.5 5.5' },
  ])('should render the $kind glyph shapes', ({ kind, shapes, marker }) => {
    const svg = render(kind);

    const paths = Array.from(svg.querySelectorAll('path')).map((path) => path.getAttribute('d'));
    expect(svg.children.length).toBe(shapes);
    expect(paths).toContain(marker);
  });

  it('should render a distinct glyph for every kind', () => {
    const markup = Object.values(StatusKind).map((kind) => render(kind).innerHTML);

    expect(new Set(markup).size).toBe(Object.values(StatusKind).length);
  });

  test.each([{ kind: 'unknown' }, { kind: '' }, { kind: undefined }, { kind: null }])(
    'should render the info glyph for the unknown kind $kind',
    ({ kind }) => {
      const infoMarkup = render(StatusKind.Info).innerHTML;

      const markup = render(kind).innerHTML;

      expect(markup).toBe(infoMarkup);
    },
  );
});
