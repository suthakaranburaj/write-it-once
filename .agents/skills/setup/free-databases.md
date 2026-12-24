# A free database

The connection string goes into `.env`, which exists after setup. The user types it there. It contains a password, so it never goes into the chat.

## PostgreSQL

1. Create an account on https://neon.com and a new project in a region near you.
2. Click "Connect", turn "Connection pooling" off and copy the connection string. It starts with `postgresql://`.
3. Paste it into `.env` after `DATABASE_URL=`, in double quotes.

## MongoDB

1. Create an account on https://www.mongodb.com/atlas and a free cluster.
2. Under "Database Access", create a user with the role "Atlas admin". Use only letters and digits in its password.
3. Under "Network Access", add your own IP address. Repeat this on every new network, such as the one at your college.
4. Click "Connect", then "Drivers", and copy the connection string. It starts with `mongodb+srv://`.
5. Put the password into it, and the name of your database after `mongodb.net/`, for example `mongodb.net/notes`.
6. Paste it into `.env` after `DATABASE_URL=`, in double quotes.
