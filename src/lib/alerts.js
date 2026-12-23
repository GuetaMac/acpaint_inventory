import Swal from "sweetalert2";

// maliit na message sa gilid, kusang nawawala
export const toast = (title, icon = "success") =>
  Swal.fire({
    toast: true,
    position: "top-end",
    icon,
    title,
    showConfirmButton: false,
    timer: 2500,
    timerProgressBar: true,
  });

export const showError = (text) =>
  Swal.fire({ icon: "error", title: "May problema", text });

export const confirmAction = async (title, text = "") => {
  const result = await Swal.fire({
    icon: "warning",
    title,
    text,
    showCancelButton: true,
    confirmButtonText: "Oo",
    cancelButtonText: "Cancel",
  });
  return result.isConfirmed;
};
