/** Contratos que la infraestructura implementa. */
import type { CompanyProfile, Partner, Principle, Product, Project, Service, SystemLayer } from './models';
import type { ProjectRequest } from './projectRequest';

export interface ContentRepository {
  company(): CompanyProfile;
  services(): readonly Service[];
  projects(): readonly Project[];
  product(): Product;
  partners(): readonly Partner[];
  layers(): readonly SystemLayer[];
  principles(): readonly Principle[];
  reasons(): readonly Principle[];
  security(): readonly Principle[];
}

export interface ProjectRequestGateway {
  send(request: ProjectRequest): Promise<void>;
}
