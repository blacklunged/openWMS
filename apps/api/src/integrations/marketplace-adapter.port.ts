import type {
  CancelExternalOrderInput,
  ConfirmAssemblyInput,
  ConfirmAssemblyResult,
  CloseExternalShipmentInput,
  CreateExternalShipmentInput,
  CredentialsCheckResult,
  ExternalOrder,
  ExternalOrderPage,
  ExternalOrderQuery,
  ExternalShipment,
  FetchLabelsInput,
  FetchLabelsResult,
  FetchShipmentDocumentsResult,
  LabelTicket,
  ListingBarcodesPage,
  ListingBarcodesQuery,
  MarketplaceCapabilities,
  MarketplaceCode,
  MarketplaceWarehouse,
  RequestLabelsInput,
  StockUpdateItem,
  StockUpdateResult,
} from '@openwms/shared';

/**
 * Единый интерфейс адаптера маркетплейса (`14-15-integrations.md §14.4`).
 *
 * - Ядро работает только с этим портом и с типами из `@openwms/shared`: названия статусов,
 *   пути и версии методов площадок остаются в реализациях адаптеров (INV-04, INV-12).
 * - Любое обращение к площадке идёт через реализации этого порта в `src/integrations/**`
 *   (INV-05); исходящие вызовы, меняющие состояние, ставятся через outbox (INV-06).
 * - Все времена в аргументах и результатах — строки ISO 8601 в UTC (INV-02).
 * - Экземпляр адаптера создаётся на аккаунт площадки: учётные данные передаются при
 *   создании реализации и в контракт не попадают, в логи не пишутся (INV-10).
 */
export interface MarketplaceAdapter {
  /** Площадка, которую обслуживает адаптер (выбор адаптера — единственное знание ядра о площадках). */
  readonly marketplace: MarketplaceCode;

  /** Возможности площадки: ядро принимает решения по ним, а не по `marketplace` (INV-04). */
  readonly capabilities: MarketplaceCapabilities;

  /** Страница заказов по фильтру и курсору (потоки опроса — `§15.1`). */
  fetchOrders(query: ExternalOrderQuery): Promise<ExternalOrderPage>;

  /** Один заказ по внешнему ID; `null` — площадка его не отдаёт (например, удалён из выдачи). */
  fetchOrder(externalOrderId: string): Promise<ExternalOrder | null>;

  /** Подтверждение сборки с грузоместами и кодами маркировки; в ответе — ссылки площадки на грузоместа (INV-15). */
  confirmAssembly(input: ConfirmAssemblyInput): Promise<ConfirmAssemblyResult>;

  /** Запрос этикеток грузомест: синхронно или заданием (`ticketId`). */
  requestLabels(input: RequestLabelsInput): Promise<LabelTicket>;

  /** Получение этикеток; состояние `NOT_READY` означает повтор позже. */
  fetchLabels(input: FetchLabelsInput): Promise<FetchLabelsResult>;

  /** Создание отгрузки на площадке (акт / поставка / отгрузка). */
  createShipment(input: CreateExternalShipmentInput): Promise<ExternalShipment>;

  /** Закрытие (подтверждение/передача) отгрузки. */
  closeShipment(input: CloseExternalShipmentInput): Promise<ExternalShipment>;

  /** Документы отгрузки; формируются не сразу, поэтому возможен `NOT_READY`. */
  fetchShipmentDocuments(externalShipmentId: string): Promise<FetchShipmentDocumentsResult>;

  /** Отправка остатков пачкой; результат — по каждой паре «артикул × склад». */
  pushStocks(items: StockUpdateItem[]): Promise<StockUpdateResult>;

  /** Отмена заказа продавцом с нейтральной причиной (код площадки подставляет адаптер). */
  cancelOrder(input: CancelExternalOrderInput): Promise<void>;

  /** Склады продавца на площадке (подключение аккаунта — `§14.5`). */
  fetchWarehouses(): Promise<MarketplaceWarehouse[]>;

  /** Проверка учётных данных аккаунта: годность, срок, права (поток `key_health`). */
  checkCredentials(): Promise<CredentialsCheckResult>;

  /** Коды из карточек товаров: алиасы ШК и отчёт о согласованности (`§14.4`). */
  fetchListingBarcodes(query: ListingBarcodesQuery): Promise<ListingBarcodesPage>;
}
