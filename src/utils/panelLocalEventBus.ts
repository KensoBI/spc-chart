import {
  BusEvent,
  BusEventBase,
  BusEventHandler,
  BusEventType,
  DataHoverEvent,
  EventBus,
  EventFilterOptions,
  FieldType,
} from '@grafana/data';
import { Observable, Unsubscribable, filter } from 'rxjs';

/** What the X values in a panel's cursor events mean. Only panels that agree can sync. */
export type CursorDomain = 'time' | 'numeric';

/** Tag every uPlot-backed panel puts on its cursor events. See `EventBusPlugin`. */
const UPLOT_TAG = 'uplot';

/**
 * uPlot synchronizes sibling plots through its own sync group. Ignore those events and
 * our own echoes on the panel bus. Other panels may publish numeric sample positions
 * or epoch timestamps, so accept hover positions only from the same X domain.
 */
export class PanelLocalEventBus implements EventBus {
  /** Events this panel published; identity is stable because the plugins reuse event objects. */
  private readonly published = new WeakSet<BusEvent>();

  constructor(
    private readonly bus: EventBus,
    private readonly domain: CursorDomain
  ) {}

  publish<T extends BusEvent>(event: T): void {
    this.published.add(event);
    this.bus.publish(event);
  }

  getStream<T extends BusEvent>(eventType: BusEventType<T>): Observable<T> {
    return this.bus.getStream(eventType).pipe(filter((event) => this.accepts(event)));
  }

  subscribe<T extends BusEvent>(eventType: BusEventType<T>, handler: BusEventHandler<T>): Unsubscribable {
    return this.getStream(eventType).subscribe({ next: handler });
  }

  removeAllListeners(): void {
    this.bus.removeAllListeners();
  }

  newScopedBus(key: string, filterOptions: EventFilterOptions): EventBus {
    return this.bus.newScopedBus(key, filterOptions);
  }

  private accepts(event: BusEvent): boolean {
    if (this.isSelfPublished(event) || isTagged(event, UPLOT_TAG)) {
      return false;
    }
    return event.type !== DataHoverEvent.type || sourceDomain(event) === this.domain;
  }

  private isSelfPublished(event: BusEvent): boolean {
    // `origin` is set by Grafana's ScopedEventBus on the first publish; the WeakSet covers
    // buses that leave it unset and events re-published by the dashboard's sync behaviour.
    return this.published.has(event) || event.origin === this.bus;
  }
}

/** `tags` is declared on BusEventBase rather than the BusEvent interface subscribers see. */
function isTagged(event: BusEvent, tag: string): boolean {
  return (event as BusEventBase).tags?.has(tag) === true;
}

/**
 * What the X value of a hover event means, read off the frame the publisher attached.
 * Senders that attach no frame (a table panel, Explore) publish timestamps by convention.
 */
function sourceDomain(event: BusEvent): CursorDomain {
  const xField = (event as DataHoverEvent).payload?.data?.fields[0];
  return xField != null && xField.type !== FieldType.time ? 'numeric' : 'time';
}
