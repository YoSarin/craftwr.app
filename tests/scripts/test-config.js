(() => {
  jasmine.getEnv().configure({
    random: false,
    failSpecWithNoExpectations: true
  });

  document.querySelector("#runTests").addEventListener("click", () => window.location.reload());
})();
