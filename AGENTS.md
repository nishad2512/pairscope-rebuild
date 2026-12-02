# Code conventions

- Study existing code and nearby repositories before changing structure or commit style.
- Follow SOLID with simple code and interface-based dependency injection.
- Keep each concern in its existing directory: controllers, services, repositories,
  interfaces, models, mappers, validators, routes, and middleware.
- Put response mapping in mappers/ and Zod schemas in validators/.
- Follow existing error handling, status enums, naming, and formatting; use Prettier.
- Add only necessary files. Do not add test files, generated build outputs, or scratch files.
- Frontend uses Atomic Design, Axios, and request/response interceptors.
- Commit each completed change using focused type(scope): description commits,
  matching the user's repositories. Do not commit secrets or unrelated changes.
- End each action with a summary of changes, verification, and commit hashes.
