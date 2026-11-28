/**
 * User Domain Entity
 * Encapsulates user account identity, validation, and safe serialization.
 */

class User {
  /**
   * @param {Object} params
   * @param {string} params.id
   * @param {string} params.name
   * @param {string} params.email
   * @param {string} params.passwordHash
   * @param {Date|string} [params.createdAt]
   * @param {Date|string} [params.updatedAt]
   */
  constructor({
    id,
    name,
    email,
    passwordHash,
    createdAt = new Date(),
    updatedAt = new Date()
  }) {
    User.validateName(name);
    User.validateEmail(email);

    if (!id || typeof id !== 'string') {
      throw new Error('User identifier is required.');
    }
    if (!passwordHash || typeof passwordHash !== 'string') {
      throw new Error('User password hash is required.');
    }

    this.id = id.trim();
    this.name = name.trim();
    this.email = email.trim().toLowerCase();
    this.passwordHash = passwordHash;
    this.createdAt = createdAt instanceof Date ? createdAt : new Date(createdAt);
    this.updatedAt = updatedAt instanceof Date ? updatedAt : new Date(updatedAt);
  }

  static validateName(name) {
    if (!name || typeof name !== 'string' || name.trim().length < 2) {
      throw new Error('Name must be at least 2 characters long.');
    }
    if (name.trim().length > 100) {
      throw new Error('Name cannot exceed 100 characters.');
    }
    return true;
  }

  static validateEmail(email) {
    if (!email || typeof email !== 'string') {
      throw new Error('Email address is required.');
    }
    const normalized = email.trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(normalized) || normalized.length > 191) {
      throw new Error('Please provide a valid email address.');
    }
    return true;
  }

  static validatePassword(password) {
    if (!password || typeof password !== 'string') {
      throw new Error('Password is required.');
    }
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long.');
    }
    if (password.length > 128) {
      throw new Error('Password cannot exceed 128 characters.');
    }
    return true;
  }

  /**
   * Returns safe representation omitting password hash.
   */
  toJSON() {
    return {
      id: this.id,
      name: this.name,
      email: this.email,
      createdAt: this.createdAt.toISOString(),
      updatedAt: this.updatedAt.toISOString()
    };
  }
}

module.exports = User;
