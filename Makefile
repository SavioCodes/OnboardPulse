.PHONY: install dev lint test build verify

install:
	npm install

dev:
	npm run dev

lint:
	npm run lint

test:
	npm test

build:
	npm run build

verify: lint test build
