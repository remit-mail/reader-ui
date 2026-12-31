// Storybook's page sends every link to the parent frame, which here is the page
// running the suite: one unhandled click replaced it and lost every test left.
document.querySelector("base")?.setAttribute("target", "_self");
navigation.addEventListener("navigate", (event) => {
	if (event.destination.sameDocument || event.downloadRequest !== null) return;
	event.preventDefault();
	throw new Error(`This story left its page for ${event.destination.url}`);
});
