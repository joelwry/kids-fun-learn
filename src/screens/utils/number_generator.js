function generateNumberSpellings(limit = 100) {
  const ones = [
    'ZERO', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE',
    'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN',
    'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN',
    'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'
  ];

  const tens = [
    '', '', 'TWENTY', 'THIRTY', 'FORTY',
    'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'
  ];

  const numberSpelling = [];

  for (let i = 0; i <= limit; i++) {
    if (i < 20) {
      numberSpelling.push(ones[i]);
    } else if (i < 100) {
      const tenPart = Math.floor(i / 10);
      const onePart = i % 10;
      numberSpelling.push(
        onePart === 0
          ? tens[tenPart]
          : `${tens[tenPart]} ${ones[onePart]}`
      );
    } else if (i === 100) {
      numberSpelling.push('ONE HUNDRED');
    }
  }

  return numberSpelling;
}

const numberSpelling = generateNumberSpellings(100);
console.log(numberSpelling);
