# FileStorter


it just uses fs.readdir(recursive) to list the contents of a directory.

it is then fed into an llm using openai sdk. I've got it pointed at a local server.
you could point it at the internet if you didn't care about your privacy for some reason. I wouldn't do that though.


# USAGE
```sh
npm i # installs the deps
npx drizzle-kit push # creates the sqlite db and applies the schema to it
npm run test # defaults to running in ~/Downloads
```

# CODED BY HUMAN
All of the code was hand written by me, no use of llms to write the code at all. not even llm web search like google ai mode.