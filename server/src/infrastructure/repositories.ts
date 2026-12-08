import mysql, { type PoolOptions, type ResultSetHeader } from 'mysql2/promise';
import type { ProjectRequest, ProjectRequestRepository } from '../domain/projectRequest.js';

export class MySqlProjectRequestRepository implements ProjectRequestRepository {
  private readonly pool;

  constructor(options: PoolOptions) {
    this.pool = mysql.createPool({ ...options, connectionLimit: 10 });
  }

  async save(request: ProjectRequest): Promise<number> {
    const [result] = await this.pool.execute<ResultSetHeader>(
      `INSERT INTO project_forms (name, email, company, project_type, description, budget_range)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        request.name,
        request.email,
        request.company ?? null,
        JSON.stringify(request.projectTypes),
        request.description ?? null,
        request.budgetRange ?? null,
      ],
    );
    return result.insertId;
  }
}

/** Solo para desarrollo sin base de datos: las solicitudes se pierden al reiniciar. */
export class InMemoryProjectRequestRepository implements ProjectRequestRepository {
  readonly saved: ProjectRequest[] = [];

  async save(request: ProjectRequest): Promise<number> {
    return this.saved.push(request);
  }
}
