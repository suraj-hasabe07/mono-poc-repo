/**
 * Database singleton to ensure all parts of the application use the same database instance
 */

import { InMemoryUserDatabase } from './InMemoryUserDatabase';
import { InMemoryUserRepository } from '../repositories/InMemoryUserRepository';
import { UserService } from '../services/UserService';

/**
 * Singleton class to manage shared database instance
 */
class DatabaseSingleton {
  private static instance: DatabaseSingleton;
  private database: InMemoryUserDatabase;
  private repository: InMemoryUserRepository;
  private userService: UserService;

  private constructor() {
    this.database = new InMemoryUserDatabase();
    this.repository = new InMemoryUserRepository(this.database);
    this.userService = new UserService(this.repository);
  }

  public static getInstance(): DatabaseSingleton {
    if (!DatabaseSingleton.instance) {
      DatabaseSingleton.instance = new DatabaseSingleton();
    }
    return DatabaseSingleton.instance;
  }

  public getDatabase(): InMemoryUserDatabase {
    return this.database;
  }

  public getRepository(): InMemoryUserRepository {
    return this.repository;
  }

  public getUserService(): UserService {
    return this.userService;
  }
}

export { DatabaseSingleton };