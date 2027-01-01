import os
from flask import Flask, jsonify
from werkzeug.exceptions import HTTPException
from app.config import Config
from app.extensions import cors, db, limiter, migrate


def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)

    os.makedirs(os.path.join(app.root_path, "..", "instance"), exist_ok=True)
    os.makedirs(app.config["UPLOAD_FOLDER"], exist_ok=True)

    db.init_app(app)
    migrate.init_app(app, db)
    cors.init_app(
        app,
        resources={r"/api/*": {"origins": app.config["CORS_ORIGINS"]}},
        supports_credentials=False,
    )
    limiter.init_app(app)

    from app.routes.admin import admin_bp
    from app.routes.auth import auth_bp
    from app.routes.catalog import catalog_bp
    from app.routes.complaints import complaints_bp
    from app.routes.notifications import notifications_bp
    from app.routes.users import users_bp
    from app.routes.volunteers import volunteers_bp

    app.register_blueprint(catalog_bp)
    app.register_blueprint(auth_bp)
    app.register_blueprint(users_bp)
    app.register_blueprint(complaints_bp)
    app.register_blueprint(volunteers_bp)
    app.register_blueprint(notifications_bp)
    app.register_blueprint(admin_bp)

    @app.after_request
    def add_security_headers(response):
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        return response

    @app.errorhandler(HTTPException)
    def handle_http_exception(err):
        return jsonify({"error": err.description, "code": err.name.upper().replace(" ", "_")}), err.code

    @app.errorhandler(429)
    def handle_rate_limit(err):
        return jsonify({"error": "Too many requests. Please wait and try again.", "code": "RATE_LIMITED"}), 429

    @app.errorhandler(500)
    def handle_internal_error(err):
        db.session.rollback()
        return jsonify({"error": "An internal server error occurred.", "code": "INTERNAL_ERROR"}), 500

    return app
