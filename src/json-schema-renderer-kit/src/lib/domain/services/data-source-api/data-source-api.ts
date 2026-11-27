import { Injectable } from '@angular/core';
import { Observable, shareReplay, take } from 'rxjs';
import { JsonSchemaRendererKitError } from '../../../errors';
import { AsyncDataSource, DataSourceOptions, MultiDataSource } from '../../models';

const AsyncAlreadyRegisteredMessage = (controlId: string): string =>
  `An async data source is already registered for control "${controlId}".`;
const MultiAlreadyRegisteredMessage = (controlId: string): string =>
  `A multi data source is already registered for control "${controlId}".`;

/**
 * Public API used by consumers of the kit library to register data sources for controls such as dropdowns, radio groups, and
 * checkbox groups. Async sources are resolved once. Multi sources are resolved once per function call.
 */
@Injectable({ providedIn: 'root' })
export class DataSourceApi {
  private readonly asyncSources = new Map<string, Observable<DataSourceOptions>>();
  private readonly multiSources = new Map<string, MultiDataSource>();

  /**
   * Registers an async data source for a control. The observable is subscribed to at most once and its first emission is reused.
   *
   * @param controlId - the identifier of the control the data source is bound to
   * @param source - the observable map of option values to translatable labels
   * @throws {JsonSchemaRendererKitError} when an async data source is already registered for the control identifier
   * @see getAsync
   * @see registerMulti
   */
  registerAsync(controlId: string, source: AsyncDataSource): void {
    if (this.asyncSources.has(controlId)) {
      throw new JsonSchemaRendererKitError(AsyncAlreadyRegisteredMessage(controlId));
    }

    this.asyncSources.set(controlId, source.pipe(take(1), shareReplay(1)));
  }

  /**
   * Registers a multi data source for a control. Each call to {@link getMulti} invokes the function and resolves the returned
   * observable once.
   *
   * @param controlId - the identifier of the control the data source is bound to
   * @param source - the function that accepts a parameter and returns an observable map of option values to translatable labels
   * @throws {JsonSchemaRendererKitError} when a multi data source is already registered for the control identifier
   * @see getMulti
   * @see registerAsync
   */
  registerMulti(controlId: string, source: MultiDataSource): void {
    if (this.multiSources.has(controlId)) {
      throw new JsonSchemaRendererKitError(MultiAlreadyRegisteredMessage(controlId));
    }

    this.multiSources.set(controlId, source);
  }

  /**
   * Gets the async data source registered for a control, if any.
   *
   * @param controlId - the identifier of the control
   * @returns the observable of the option map, or undefined when none is registered
   * @see registerAsync
   */
  getAsync(controlId: string): Observable<DataSourceOptions> | undefined {
    return this.asyncSources.get(controlId);
  }

  /**
   * Gets the options of a multi data source for a control and parameter. The observable returned by the registered function is
   * resolved once.
   *
   * @param controlId - the identifier of the control
   * @param parameter - the parameter passed to the registered function (for example the value of a watched field)
   * @returns the observable of the option map, or undefined when none is registered
   * @see registerMulti
   */
  getMulti(controlId: string, parameter: unknown): Observable<DataSourceOptions> | undefined {
    const source = this.multiSources.get(controlId);
    if (source === undefined) {
      return undefined;
    }

    return source(parameter).pipe(take(1));
  }
}
