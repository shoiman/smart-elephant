/**
 * Children Service
 * Child profiles of the logged-in parent and per-child settings
 */

import { ENDPOINTS } from './api-config';
import { httpClient } from './http-client';
import type { Child, ChildProfileForm, ChildSettings } from './api-types';

export class ChildrenService {
  /**
   * GET /children - the family's children, oldest first
   */
  static async list(): Promise<Child[]> {
    return httpClient.get<Child[]>(ENDPOINTS.children.list);
  }

  /**
   * POST /children - a guest of this session becomes this child and keeps its stars
   */
  static async create(form: ChildProfileForm): Promise<Child> {
    return httpClient.post<Child>(ENDPOINTS.children.list, form);
  }

  /**
   * PUT /children/{id}
   */
  static async update(childId: number, form: ChildProfileForm): Promise<Child> {
    return httpClient.put<Child>(ENDPOINTS.children.byId(childId), form);
  }

  /**
   * DELETE /children/{id} - games, answers and stars go with the child; 204
   */
  static async remove(childId: number): Promise<void> {
    return httpClient.delete<void>(ENDPOINTS.children.byId(childId));
  }

  /**
   * PATCH /children/{id}/settings - language and level of the child's own (or the guest's) screen
   */
  static async updateSettings(childId: number, settings: ChildSettings): Promise<Child> {
    return httpClient.patch<Child>(ENDPOINTS.children.settings(childId), settings);
  }
}

export default ChildrenService;
