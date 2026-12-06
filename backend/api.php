<?php

session_set_cookie_params([
    "lifetime" => 0,
    "path" => "/",
    "httponly" => true,
    "samesite" => "Lax",
]);

header("Access-Control-Allow-Origin: http://localhost:4200");
header("Access-Control-Allow-Credentials: true");
header("Access-Control-Allow-Methods: GET, POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER["REQUEST_METHOD"] === "OPTIONS") {
    http_response_code(200);
    exit();
}

session_start();

require_once "usuario.php";

function responder($codigo, $cuerpo)
{
    http_response_code($codigo);
    echo json_encode($cuerpo);
    exit();
}


function validarRegistro($datos)
{
    $nombre = trim((string) ($datos["nombre"] ?? ""));
    if ($nombre === "" || mb_strlen($nombre) > 100) {
        return "El nombre es requerido (máximo 100 caracteres)";
    }
    return validarCredenciales($datos);
}


function validarCredenciales($datos)
{
    $correo = trim((string) ($datos["correo"] ?? ""));
    if (!filter_var($correo, FILTER_VALIDATE_EMAIL) || mb_strlen($correo) > 150) {
        return "El correo no es válido";
    }
    $password = (string) ($datos["password"] ?? "");
    if (mb_strlen($password) < 6) {
        return "La contraseña debe tener al menos 6 caracteres";
    }
    return null;
}


function usuarioEnSesion()
{
    return $_SESSION["usuario"] ?? null;
}


function cerrarSesion()
{
    $_SESSION = [];
    $parametros = session_get_cookie_params();
    setcookie(session_name(), "", [
        "expires" => time() - 3600,
        "path" => $parametros["path"],
        "httponly" => $parametros["httponly"],
        "samesite" => $parametros["samesite"],
    ]);
    session_destroy();
}

try {
    $metodo = $_SERVER["REQUEST_METHOD"];
    $accion = $_GET["accion"] ?? "";
    $datos = json_decode(file_get_contents("php://input"), true) ?? [];

    switch ("$metodo $accion") {
        case "POST registro":
            $error = validarRegistro($datos);
            if ($error) {
                responder(400, ["estado" => false, "mensaje" => $error]);
            }
            $usuario = new Usuario();
            $usuario->nombre = trim($datos["nombre"]);
            $usuario->correo = mb_strtolower(trim($datos["correo"]));
            $usuario->password = $datos["password"];
            $yaRegistrado = ["estado" => false, "mensaje" => "El correo ya está registrado"];
            if ($usuario->existeCorreo()) {
                responder(409, $yaRegistrado);
            }
            try {
                $nuevoId = $usuario->registrar();
            } catch (mysqli_sql_exception $e) {

                if ($e->getCode() === 1062) {
                    responder(409, $yaRegistrado);
                }
                throw $e;
            }
            responder(201, ["estado" => true, "id" => $nuevoId]);

        case "POST login":
            $error = validarCredenciales($datos);
            if ($error) {
                responder(400, ["estado" => false, "mensaje" => $error]);
            }
            $usuario = new Usuario();
            $usuario->correo = mb_strtolower(trim($datos["correo"]));
            $usuario->password = $datos["password"];
            $encontrado = $usuario->autenticar();
            if (!$encontrado) {
                responder(401, ["estado" => false, "mensaje" => "Correo o contraseña incorrectos"]);
            }

            session_regenerate_id(true);
            $_SESSION["usuario"] = [
                "id" => $encontrado["id"],
                "nombre" => $encontrado["nombre"],
                "correo" => $encontrado["correo"],
            ];
            responder(200, ["estado" => true, "usuario" => $_SESSION["usuario"]]);

        case "GET sesion":
            $actual = usuarioEnSesion();
            if (!$actual) {
                responder(401, ["activa" => false, "mensaje" => "La sesión no es válida o ha expirado"]);
            }
            responder(200, ["activa" => true, "usuario" => $actual]);

        case "POST logout":
            cerrarSesion();
            responder(200, ["estado" => true]);

        case "GET usuarios":
            if (!usuarioEnSesion()) {
                responder(401, ["mensaje" => "Debe iniciar sesión para ver los usuarios"]);
            }
            $usuario = new Usuario();
            responder(200, $usuario->listar());

        default:
            responder(404, ["mensaje" => "Acción no encontrada"]);
    }
} catch (Throwable $e) {

    error_log("api.php: " . $e->getMessage());
    responder(500, ["mensaje" => "Error en el servidor"]);
}
