# A free database

The address goes into the file `.env`, which exists after setup. The user types it there. It holds a password, so it never goes into the chat.

## PostgreSQL

1. Make an account on https://neon.com and a new project. Pick a place near you.
2. Press "Connect", switch "Connection pooling" off and copy the address. It starts with `postgresql://`.
3. Put it into `.env` behind `DATABASE_URL=`, in double quotes.

## MongoDB

1. Make an account on https://www.mongodb.com/atlas and a free cluster.
2. Under "Database Access", make a user with the role "Atlas admin". Use only letters and digits in its password.
3. Under "Network Access", add your own IP address. Do this again in another network, such as the one of your college.
4. Press "Connect", then "Drivers", and copy the address. It starts with `mongodb+srv://`.
5. Put the password into it, and the name of your database behind `mongodb.net/`, such as `mongodb.net/notes`.
6. Put it into `.env` behind `DATABASE_URL=`, in double quotes.
