export interface ProjectRequest {
  name: string;
  email: string;
  company?: string;
  projectTypes: string[];
  description?: string;
  budgetRange?: string;
}

export interface ProjectRequestRepository {
  save(request: ProjectRequest): Promise<number>;
}

export interface Notifier {
  notify(request: ProjectRequest): Promise<void>;
}

export interface Logger {
  error(message: string, error: unknown): void;
}
