export type AppointmentSummary = {
  datetime: string;
  barberName: string;
  serviceNames: string[];
};

export type TrendAppointment = {
  startsAt: Date;
  status: 'scheduled' | 'completed' | 'cancelled' | 'no_show';
  price: number;
};

export type TrendOrder = {
  createdAt: Date;
  total: number;
};

export interface StatsRepository {
  countAppointments(where: { from: Date; to: Date; barberUserId?: string }): Promise<number>;
  sumCompletedServices(where: { from: Date; to: Date; barberUserId?: string }): Promise<number>;
  sumActiveOrders(where: { from: Date; to: Date }): Promise<number>;
  listTrendAppointments(where: { from: Date; to: Date; barberUserId?: string }): Promise<TrendAppointment[]>;
  listPaidOrders(where: { from: Date; to: Date }): Promise<TrendOrder[]>;
  countNewClients(from: Date): Promise<number>;
  lowStockThreshold(): Promise<number>;
  countLowStock(threshold: number): Promise<number>;
  countAdmins(): Promise<number>;
  nextAppointment(userId: string, from: Date): Promise<AppointmentSummary | null>;
  recentCompleted(userId: string, take: number): Promise<AppointmentSummary[]>;
}
