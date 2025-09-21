// const delaysMs = [100, 200, 300, 500, 700, 1000, 1500, 1800, 2000, 2500];
const delaysMs = Array.from({ length: 26 }, (_, i) => i * 100 || 50);

function getRandomValue(array) {
  const randomIndex = Math.floor(Math.random() * array.length);
  const randomElement = array[randomIndex];
  return randomElement;
}

export function doSomeHeavyTask() {
  // Simulate delay
  const delayMs = getRandomValue(delaysMs);

  // Simulate error
  const errorOccurred = Math.random() > 0.8;

  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (errorOccurred) reject(delayMs);
      resolve(delayMs);
    }, delayMs);
  });
}
