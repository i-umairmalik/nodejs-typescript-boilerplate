
// README.md - Functional Programming Instructions
/*
# Functional Node.js TypeScript App with Dependency Injection

## 🧬 Functional Architecture Features

### Core Principles
- ✅ **Pure Functions**: No side effects, predictable outputs
- ✅ **Immutability**: Data structures never mutated
- ✅ **Function Composition**: Building complex operations from simple functions
- ✅ **Higher-Order Functions**: Functions that operate on other functions
- ✅ **Currying**: Transforming multi-argument functions
- ✅ **Monads**: Maybe and Either for safe operations

### Key Features
- ✅ **Functional Dependency Injection** with closures
- ✅ **Function Factories** instead of classes
- ✅ **Immutable Data Flow** with Ramda.js
- ✅ **Functional Error Handling** with Either monad
- ✅ **Pure Business Logic** separated from side effects
- ✅ **Composable Services** using function composition

## 🚀 Installation & Setup

1. Install dependencies:
```bash
npm install
```

2. Start MongoDB and Redis:
```bash
# MongoDB (Docker)
docker run -d -p 27017:27017 --name mongodb mongo

# Redis (Docker)  
docker run -d -p 6379:6379 --name redis redis
```

3. Create .env file with your configuration

4. Run the application:
```bash
# Development with hot reload
npm run dev

# Production build
npm run build && npm start
```

## 🏗️ Functional Architecture Explained

### Function Factories vs Classes
Instead of classes, we use function factories that return objects with methods:

```typescript
// ❌ Class-based (OOP)
class UserService {
  constructor(private repo: UserRepository) {}
  async createUser(data) { ... }
}

// ✅ Function-based (FP)
const createUserService = (repo: UserRepository) => ({
  createUser: async (data) => { ... }
});
```

### Dependency Injection with Closures
Dependencies are injected through function parameters and captured in closures:

```typescript
// Service factory captures dependencies in closure
export const createUserService = (
  userRepository: UserRepository,
  cacheService: CacheService,
  socketService: SocketService
) => {
  // All methods have access to dependencies via closure
  const createUser = async (userData) => {
    const user = await userRepository.create(userData);
    await cacheService.invalidatePattern('users:*');
    socketService.emit('user:created', user);
    return user;
  };
  
  return { createUser };
};
```

### Function Composition for Complex Operations
Complex operations are built by composing simpler functions:

```typescript
// Compose validation and processing
const handleUserCreation = pipe(
  validateUserData,
  chainEither(async (userData) => await userService.createUser(userData))
);
```

### Monads for Safe Operations
Either monad handles errors functionally:

```typescript
// Instead of try/catch everywhere
const result = await createUser(userData);
if (result.type === 'left') {
  // Handle error
} else {
  // Handle success
}
```

## 📡 API Endpoints (Same as Before)

### Users
- `POST /api/users` - Create user
- `GET /api/users` - Get all users (paginated)
- `GET /api/users/:id` - Get user by ID
- `PUT /api/users/:id` - Update user
- `DELETE /api/users/:id` - Delete user

### Health
- `GET /api/health` - Health check
- `GET /api/health/cache-test` - Test cache functionality

## 🧪 Testing with curl

Create user:
```bash
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Jane Doe","email":"jane@example.com","age":25}'
```

Get users with pagination:
```bash
curl "http://localhost:3000/api/users?page=1&limit=5"
```

Health check:
```bash
curl http://localhost:3000/api/health
```

## 🔌 Socket.IO Events

Connect and test:
```javascript
const socket = io('http://localhost:3000');

// Listen to user events
socket.on('user:created', (data) => console.log('New user:', data));
socket.on('user:updated', (data) => console.log('Updated user:', data));
socket.on('user:deleted', (data) => console.log('Deleted user:', data));

// Send message
socket.emit('message', { message: 'Hello from functional client!' });

// Join room
socket.emit('join:room', 'user-updates');
```

## 🧬 Functional Programming Benefits

### 1. **Predictability**
- Pure functions always return the same output for the same input
- No hidden side effects or state mutations
- Easier to reason about and debug

### 2. **Testability** 
- Each function can be tested in isolation
- No mocking of class instances required
- Dependencies are explicit parameters

### 3. **Composability**
- Small functions combine to create complex behavior
- Reusable function components
- Pipeline-based data processing

### 4. **Immutability**
- Data never changes, new data is created
- Prevents accidental mutations
- Safer concurrent operations

### 5. **Error Handling**
- Functional error handling with Either monad
- Explicit error paths in type system  
- No unexpected exceptions

## 🔧 Development Tips

### Function Composition
Use `pipe` for left-to-right data flow:
```typescript
const processUser = pipe(
  validateUser,
  transformUser,
  saveUser
);
```

### Currying for Reusable Validation
```typescript
const validateAge = curry((min: number, max: number, age: number) => 
  age >= min && age <= max
);

const isAdult = validateAge(18, 120);
const isMinor = validateAge(0, 17);
```

### Safe Operations with Maybe
```typescript
const safeGetUser = maybe((user: User) => user.name);
const userName = safeGetUser(possiblyNullUser); // string | null
```

## 📚 Libraries Used

- **Ramda**: Functional utility library
- **Awilix**: Dependency injection container  
- **Joi**: Schema validation
- **Socket.IO**: Real-time communication
- **Mongoose**: MongoDB object modeling
- **Redis**: Caching and session storage

This functional architecture provides better maintainability, testability, and reasoning about code flow compared to traditional OOP approaches in JavaScript/TypeScript.
*/</AppContainer>