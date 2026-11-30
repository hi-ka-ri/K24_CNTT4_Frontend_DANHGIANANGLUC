import { useEffect, useState } from 'react';

// Trả về giá trị `value` sau khi nó đứng yên đủ `delay` ms.
export default function useDebounce(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);

  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id); // gõ tiếp thì huỷ hẹn giờ cũ
  }, [value, delay]);

  return debounced;
}
