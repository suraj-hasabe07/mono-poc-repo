/**
 * PropertyPathResolver
 * Utility for resolving property paths in nested objects and arrays
 * Supports dot notation and array indexing
 */

/**
 * Represents a parsed segment of a property path
 */
interface PathSegment {
  type: 'property' | 'array';
  key: string;
  index?: number;
}

/**
 * Result of property path resolution
 */
export interface PropertyResolutionResult {
  value: unknown;
  exists: boolean;
  fullPath: string;
}

/**
 * PropertyPathResolver provides utilities for working with property paths
 * in nested objects and arrays using dot notation and array indexing
 */
export class PropertyPathResolver {
  /**
   * Parses a property path string into segments
   * Supports:
   * - Dot notation: "user.address.city"
   * - Array indexing: "items[0].name"
   * - Mixed: "user.orders[0].items[1].name"
   * 
   * @param path - The property path to parse
   * @returns Array of path segments
   */
  static parsePath(path: string): PathSegment[] {
    if (!path || typeof path !== 'string') {
      return [];
    }

    const segments: PathSegment[] = [];
    let current = '';
    let i = 0;

    while (i < path.length) {
      const char = path[i];

      if (char === '.') {
        // End of property segment
        if (current) {
          segments.push({ type: 'property', key: current });
          current = '';
        }
      } else if (char === '[') {
        // Start of array index
        if (current) {
          segments.push({ type: 'property', key: current });
          current = '';
        }

        // Find the closing bracket
        i++; // Skip opening bracket
        let indexStr = '';
        while (i < path.length && path[i] !== ']') {
          indexStr += path[i];
          i++;
        }

        if (i >= path.length) {
          throw new Error(`Unclosed array bracket in path: ${path}`);
        }

        // Parse the index
        const index = parseInt(indexStr, 10);
        if (isNaN(index)) {
          throw new Error(`Invalid array index "${indexStr}" in path: ${path}`);
        }

        segments.push({ type: 'array', key: indexStr, index });
      } else {
        current += char;
      }

      i++;
    }

    // Add final segment if exists
    if (current) {
      segments.push({ type: 'property', key: current });
    }

    return segments;
  }

  /**
   * Resolves a property path in an object and returns the value
   * 
   * @param obj - The object to resolve the path in
   * @param path - The property path to resolve
   * @returns Resolution result with value, existence flag, and full path
   */
  static resolvePath(obj: unknown, path: string): PropertyResolutionResult {
    if (obj === null || obj === undefined) {
      return {
        value: undefined,
        exists: false,
        fullPath: path,
      };
    }

    try {
      const segments = this.parsePath(path);
      let current: any = obj;
      const resolvedSegments: string[] = [];

      for (const segment of segments) {
        if (current === null || current === undefined) {
          return {
            value: undefined,
            exists: false,
            fullPath: this.buildPath(resolvedSegments),
          };
        }

        if (segment.type === 'property') {
          // Property access
          if (typeof current !== 'object' || !(segment.key in current)) {
            return {
              value: undefined,
              exists: false,
              fullPath: this.buildPath([...resolvedSegments, segment.key]),
            };
          }

          current = current[segment.key];
          resolvedSegments.push(segment.key);
        } else if (segment.type === 'array') {
          // Array access
          if (!Array.isArray(current)) {
            return {
              value: undefined,
              exists: false,
              fullPath: this.buildPath([...resolvedSegments, `[${segment.key}]`]),
            };
          }

          const index = segment.index!;
          if (index < 0 || index >= current.length) {
            return {
              value: undefined,
              exists: false,
              fullPath: this.buildPath([...resolvedSegments, `[${segment.key}]`]),
            };
          }

          current = current[index];
          resolvedSegments.push(`[${segment.key}]`);
        }
      }

      return {
        value: current,
        exists: true,
        fullPath: this.buildPath(resolvedSegments),
      };
    } catch (error) {
      // If parsing fails, return not found
      return {
        value: undefined,
        exists: false,
        fullPath: path,
      };
    }
  }

  /**
   * Gets a property value from an object using a path
   * This is a convenience method that returns just the value
   * 
   * @param obj - The object to get the value from
   * @param path - The property path
   * @returns The resolved value or undefined if not found
   */
  static getValue(obj: unknown, path: string): unknown {
    return this.resolvePath(obj, path).value;
  }

  /**
   * Checks if a property path exists in an object
   * 
   * @param obj - The object to check
   * @param path - The property path
   * @returns True if the path exists, false otherwise
   */
  static pathExists(obj: unknown, path: string): boolean {
    return this.resolvePath(obj, path).exists;
  }

  /**
   * Builds a property path string from segments
   * 
   * @param segments - Array of path segments
   * @returns The constructed path string
   */
  private static buildPath(segments: string[]): string {
    if (segments.length === 0) {
      return '';
    }

    let path = segments[0];
    for (let i = 1; i < segments.length; i++) {
      const segment = segments[i];
      if (segment.startsWith('[')) {
        // Array index - no dot needed
        path += segment;
      } else {
        // Property - add dot
        path += '.' + segment;
      }
    }

    return path;
  }

  /**
   * Validates that all property paths in an array are valid
   * 
   * @param paths - Array of property paths to validate
   * @returns Object with validation result and any errors
   */
  static validatePaths(paths: string[]): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    for (const path of paths) {
      try {
        this.parsePath(path);
      } catch (error) {
        if (error instanceof Error) {
          errors.push(`Invalid path "${path}": ${error.message}`);
        } else {
          errors.push(`Invalid path "${path}": Unknown error`);
        }
      }
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Extracts all property paths that would be accessed when resolving a path
   * This is useful for dependency tracking
   * 
   * @param path - The property path to analyze
   * @returns Array of all property paths that would be accessed
   */
  static getAccessedPaths(path: string): string[] {
    try {
      const segments = this.parsePath(path);
      const paths: string[] = [];
      const currentSegments: string[] = [];

      for (const segment of segments) {
        if (segment.type === 'property') {
          currentSegments.push(segment.key);
        } else if (segment.type === 'array') {
          currentSegments.push(`[${segment.key}]`);
        }

        paths.push(this.buildPath([...currentSegments]));
      }

      return paths;
    } catch (error) {
      // If parsing fails, return the original path
      return [path];
    }
  }
}